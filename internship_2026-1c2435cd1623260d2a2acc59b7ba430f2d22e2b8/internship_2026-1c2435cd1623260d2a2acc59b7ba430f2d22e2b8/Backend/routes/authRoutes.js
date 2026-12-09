const user=require('../models/User')
const bcrypt=require('bcryptjs')

const registerUser=async(req,res)=>{
    const {username,email,password}=req.body
    try{
        const existingUser=await user.findOne({email})
        if(existingUser){
            return res.status(400).json({message:'User already exists'})
        }
        const hashedPassword=await bcrypt.hash(password,10)
        const newUser=new user({username,email,password:hashedPassword})
        await newUser.save()
        res.status(201).json({message:'User registered successfully'})
    }catch(error){
        res.status(500).json({message:'Server error'})
    }
}

const loginUser=async(req,res)=>{
    const {email,password}=req.body
    try{
        const existingUser=await user.findOne({email})
        if(!existingUser){
            return res.status(400).json({message:'Invalid credentials'})
        }
        const isPasswordValid=await bcrypt.compare(password,existingUser.password)
        if(!isPasswordValid){
            return res.status(400).json({ message:'Invalid credentials'})
        }
        res.status(200).json({message:'Login successful'})
    }catch(error){
        res.status(500).json({message:'Server error'})
    }
}

module.exports={registerUser,loginUser} 