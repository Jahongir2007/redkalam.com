import jwt from 'jsonwebtoken';
import { ADMIN_ROLES } from '../constants/adminroles.js';

export const requireRole = async (req, res, next) => {
    try{
        const {adminId, username, email, role, isActive} = req.admin;
        if(role === ADMIN_ROLES.REVIEWER || role === ADMIN_ROLES.CONTENT_MANAGER){
            return res.status(403).json({
                message: `${role} is forbidden for this action`,
                data: {
                    success: false
                }
            });
        }
        next();
    }catch(err){
        next(err);
    }
}

export const checkAdminActive = async (req, res, next) => {
    try{
        const {adminId, username, email, role, isActive} = req.admin;
        if(!isActive){
            return res.status(403).json({
                message: "Your admin account is inactive",
                data: {
                    success: false
                }
            });
        }

        next();
    }catch(err){
        next(err);
    }
}