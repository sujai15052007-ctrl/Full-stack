const Users=require('../models/userModel')
const bcrypt=require('bcryptjs')
const register=async(req,res)=>{
    const {name,email,password,role}=req.body
    try{
        const {name,email,password,role}=req.body
        
        const existingUser=await User.findOne({email})
        if(existingUser){
            return res.status(400).json({msg:"email already exists"})
        }
        const hashedPassword=await bcrypt.hash(password,12)
        const user=await User.create({
            name,
            email,
            password:hashedPassword
        })
        res.status(201).json({
            msg:"User registered successfully",
            user 
        })

    }catch (error) {
        res.status(500).json({msg:"registration failed"})
    }
}
module.exports={register}