import asyncHandler from "express-async-handler";
import User from "../models/User.js";
import { OAuth2Client } from "google-auth-library";
import jwt from "jsonwebtoken";

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: "1d",
  });
};

// creating a user

const registerUser = asyncHandler(async (req, res) => {
    console.log(req.body)
  const { name, email, password } = req.body;
  try {
    if (!name || !email || !password) {
      res.status(400);
      throw new Error("please add all fields");
    }
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({
        message: "user alreaddy exist",
      });
    }
    const user=await User.create({
        name:name,
        email:email,
        password:password
    })
    if(user){
        res.status(201).json({
            _id:user._id,
            name:user.name,
            email:user.email,
            token:generateToken(user._id)
        })
    }else{
        res.status(400).json({
            message:"Invalid user"
        })
    }
  } catch (error) {
    console.log("error happend in user registeration side" + error.message);
    res.status(500).send({
      message: error.message,
    });
  }
});


// login user function

const loginUser=asyncHandler(async(req,res)=>{
  try {
      const {email ,password}=req.body;
    if(!email || !password){
        res.status(400);
        throw new Error("please add all fields")
    }
    const user =await User.findOne({email})
    if(user && (await user.matchPassword(password))){
        res.json({
            _id:user._id,
            name:user.name,
            email:user.email,
            preferredRole:user.preferredRole,
            token:generateToken(user._id)
        })
    }else{
        res.status(400).json({
            message:"Invalid email or password"
        })
    }
  } catch (error) {
    console.log(error)
res.status(400).json({
    message:"Something went wrong"
})
}
})

const googleLogin = asyncHandler(async (req, res) => {
  
    const { token } = req.body; 

   
    const ticket = await client.verifyIdToken({
        idToken: token,
        audience: process.env.GOOGLE_CLIENT_ID,
    });
    

    const payload = ticket.getPayload();
    const { email_verified, name, email, sub: googleId } = payload;

    if (!email_verified) {
        res.status(401);
        throw new Error('Google email not verified. Login failed.');
    }
    
    
    let user = await User.findOne({ email });

    if (user) {
        
        if (!user.googleId) {
            user.googleId = googleId;
            await user.save();
        }
    } else {
        
        user = await User.create({ name, email, googleId, password: null });
    }

    
    if (user) {
        res.status(200).json({
            _id: user._id,
            name: user.name,
            email: user.email,
            preferredRole: user.preferredRole,
            token: generateToken(user._id),
        });
    } else {
        res.status(400);
        throw new Error('Could not process user creation or login via Google.');
    }
});

const getUserProfile=asyncHandler(async(req,res)=>{
try {
    const user=req.user;
if(user){
    res.json({
        _id:user._id,
        name:user.name,
        email:user.email,
        preferredRole: req.user.preferredRole,
        token: generateToken(req.user._id),
    })
}else{
    res.status(404);
    throw new Error("user is not found")
}
} catch (error) {
    res.status(400).json({
        message:"something went wrong"
    })
}
});


const updateUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  user.name = req.body.name || user.name;
  user.email = req.body.email || user.email;
  user.preferredRole = req.body.preferredRole || user.preferredRole;

  if (req.body.password) {
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(req.body.password, salt);
  }

  const updatedUser = await user.save();

  res.status(200).json({
    _id: updatedUser._id,
    name: updatedUser.name,
    email: updatedUser.email,
    preferredRole: updatedUser.preferredRole,
    token: generateToken(updatedUser._id),
  });
});

export {registerUser,loginUser,googleLogin,getUserProfile,updateUserProfile}