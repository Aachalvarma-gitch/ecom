const { eq } = require("drizzle-orm");
const db = require("../config/db");
const admin = require("../models/admin");
const bcrypt=require('bcryptjs')
const jwt=require("jsonwebtoken");

const adminLogin = async (req, res) => {
    try {
        const {email,password}=req.body
        // select * from admin where email=email
        const [result]=await db.select().from(admin).where(eq(admin.email,email))
        if (!result) {
            return res.status(401).json({
                message:"invalid credentials"
            })
        }

        const verify=await bcrypt.compare(password,result.password)
        if (!verify) {
             return res.status(401).json({
                 message:"invalid credentials"
             })
         }

         const newVersion = result.tokenVersion + 1
         await db
             .update(admin)
             .set({ tokenVersion: newVersion })
             .where(eq(admin.id, result.id))

         const token=jwt.sign({id:result.id,email:result.email,tokenVersion:newVersion},process.env.JWT_SECRET,{expiresIn:"1h"})
         
         // send cookie
         res.cookie("token", token, {
              httpOnly: true,
              secure: process.env.NODE_ENVL === "production",
              maxAge: 3600000 // 1 hour
         }); 

         return res.status(200).json({
             message: "login success",
             result: {
                 id: result.id,
                 name: result.name,
                 email: result.email
             },
             token: token
         });

     } catch (error) {
         console.error(error)
         return res.status(500).json({
             message: "unable to login"
         });
     }
 };


const adminLogout = async (req, res) => {
    try {
        res.clearCookie("token", {
            httpOnly: true,
            secure: process.env.NODE_ENVL === "production",
        });

        return res.status(200).json({
            message: "logout success",
        });
    } catch (error) {
        console.error(error)
        return res.status(500).json({
            message: "unable to logout"
        });
    }
};
const adminChangePAssword = async (req, res) => {
    try {

        return res.status(200).json({
            message: "password change success",
        });
    } catch (error) {
        console.error(error)
        return res.status(500).json({
            message: "unable to change password"
        });
    }
};

module.exports = {adminLogin, adminLogout,adminChangePAssword };