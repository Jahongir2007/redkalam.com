import jwt from 'jsonwebtoken';
import { ADMIN_ROLES } from '../constants/adminroles.js';
import { redisConnection as redis } from '../config/redis.js';
import { User } from '../models/user.model.js';
import { Admin } from '../models/admin.model.js';
import { ROLE_PERMISSIONS } from '../constants/adminpremissions.js';

const notAuthorized = (res, message = "Not authorized") =>
    res.status(401).json({
        message,
        data: {
            success: false,
        }
    });

// jwt.verify() throws JsonWebTokenError for a malformed, unsigned or forged token, and its
// subclasses TokenExpiredError and NotBeforeError for a token outside its validity window.
// Those mean "sign in again" (401), not a server failure (500).
const tokenErrorMessage = (err) =>
    err instanceof jwt.TokenExpiredError ? "Your session has expired. Please log in again" : "Not authorized";

export const authMiddleware = async (req, res, next) => {
    try{
        const authHeader = req.headers.authorization;

        if(!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                message: 'Not authorized',
                data: {
                    success: false,
                }
            })
        }

        const userToken = authHeader.split(' ')[1];
        const decodedUserToken = jwt.verify(userToken, process.env.JWT_SECRET);

        const cacheKey = `auth:user:${decodedUserToken.userId}`;
        const cacheData = await redis.get(cacheKey);
        let user = cacheData ? JSON.parse(cacheData) : null;
        if(!user){
            user = await User.findById(decodedUserToken.adminId).select("isBanned").lean();
            
            if(!user){
                return res.status(401).json({
                    message: "Unauthorized",
                    data: {
                        success: false
                    }
                });
            }

            await redis.set(cacheKey, JSON.stringify(user), "EX", 600)
        }


        if(user.isBanned){
            return res.status(403).json({
                message: "Your account is banned",
                data: {
                    success: false
                }
            });
        }
        // Admin tokens are signed with the same secret but carry adminId, not userId
        if (!decodedUserToken.userId) {
            return notAuthorized(res);
        }

        req.user = decodedUserToken;
        next();
    }catch(err){
        if (err instanceof jwt.JsonWebTokenError) {
            return notAuthorized(res, tokenErrorMessage(err));
        }
        next(err);
    }
}

export const adminAuthMiddleware = async (req, res, next) => {
    try{
        const authHeader = req.headers.authorization;

        if(!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                message: 'Not authorized',
                data: {
                    success: false,
                }
            });
        }

        const adminToken = authHeader.split(' ')[1];
        const decodedAdminToken = jwt.verify(adminToken, process.env.JWT_SECRET);

        // if(decodedAdminToken.role !== 'super_admin') {
        //     return res.status(403).json({
        //         message: 'Forbidden',   
        //         data: {
        //             success: false,
        //         }
        //     });
        // }

        if (!Object.values(ADMIN_ROLES).includes(decodedAdminToken.role)) {
            return notAuthorized(res);
        }

        const admin = await Admin.findOne({
            _id: decodedAdminToken.adminId,
            isDeleted: false,
        }).select({
            _id: 1,
            username: 1,
            email: 1,
            role: 1,
            isActive: 1,
            isDeleted: 1
        }).lean();

        if(!admin || admin.isDeleted){
            return res.status(401).json({
                message: "Not authorized",
                data: {
                    success: false
                }
            });
        }

        if (!admin.isActive){
            return res.status(403).json({ 
                message: "Your admin account is inactive", 
                data: { 
                    success: false 
                } 
            });
        }

        req.admin = { ...decodedAdminToken, role: admin.role, permissions: ROLE_PERMISSIONS[admin.role] ?? [] };
        next();
    }catch(err){
        if (err instanceof jwt.JsonWebTokenError) {
            return notAuthorized(res, tokenErrorMessage(err));
        }
        next(err);
    }
}