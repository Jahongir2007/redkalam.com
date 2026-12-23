import jwt from 'jsonwebtoken';
import { ADMIN_ROLES } from '../constants/adminroles.js';
import { redisConnection as redis } from '../config/redis.js';
import { User } from '../models/user.model.js';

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
        req.user = decodedUserToken;
        next();
    }catch(err){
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
            return res.status(400).json({
                message: "Invalid admin role",
                data: {
                    success: false
                }
            });
        }

        req.admin = decodedAdminToken;
        next();
    }catch(err){
        next(err);
    }
}