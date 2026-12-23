import jwt from 'jsonwebtoken';
import { ADMIN_ROLES } from '../constants/adminroles.js';
import { Admin } from '../models/admin.model.js';
import { ROLE_PERMISSIONS } from '../constants/adminpremissions.js';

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

        const admin = await Admin.findOne({
            _id: decodedAdminToken.adminId,
            isDeleted: false,
            isActive: true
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
        next(err);
    }
}