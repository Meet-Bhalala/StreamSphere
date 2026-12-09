import {asyncHandler} from "../utils/asyncHandler.js"
import {ApiError} from "../utils/ApiError.js"
import {User} from "../models/user.model.js"
import {deleteOnCloudinary, uploadOnCloudinary} from "../utils/cloudinary.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import jwt from "jsonwebtoken"
import mongoose from "mongoose"
import { Video } from "../models/video.model.js"

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
}



const generateAccessAndRefereshTokens= async(userId) => {
    try {
        const user =await User.findById(userId)
        const accessToken=user.generateAccessToken()
        const refreshToken=user.generateRefreshToken()

        user.refreshToken=refreshToken;
        await user.save({ validateBeforeSave:false })

        return {accessToken,refreshToken}

    } catch (error) {
        throw new ApiError(500,"Something went wrong while generating refresh and access tokens")
    }
}

const registerUser= asyncHandler( async (req,res) => {
    // get user detailes from frontend
    // validation
    const {fullName,email,username,password}=req.body
    if(
        [fullName,email,username,password].some((field)=> field?.trim()==="")
    ){
        throw new ApiError(400,"all field are required")
    }

    const existedUser= await User.findOne({
        $or:[{username},{email}]
    })

    if(existedUser)
    {
        throw new ApiError(409,"User with email or username already exist")
    }

    const avatarLocalPath=req.files?.avatar[0]?.path;

    let coverImageLocalPath;
    if(req.files && Array.isArray(req.files.coverImage) && req.files.coverImage.length>0)
    {
        coverImageLocalPath=req.files.coverImage[0].path
    }
    
    if(!avatarLocalPath)
    {
        throw new ApiError(400,"Avatar file is required")
    }
        
    const avatar=await uploadOnCloudinary(avatarLocalPath)
    const coverImage=await uploadOnCloudinary(coverImageLocalPath)

    if(!avatar)
    {
        throw new ApiError(400,"Avatar file is required")
    }

    const user=await User.create({
        fullName,
        avatar:avatar.secure_url,
        coverImage:coverImage?.secure_url || "",
        email,
        password,
        username:username.toLowerCase(),
    })

    const createdUser=await User.findById(user._id).select(
        "-password -refreshToken"
    )

    if(!createdUser)
    {
        throw new ApiError(500,"Something went wrong while registering the user")
    }

    return res.status(201).json(
        new ApiResponse(200,createdUser,"User register Successfully")
    )

})

const loginUser = asyncHandler(async (req,res)=>{
    // req body -> data
    // username or email
    // find the user
    // password check
    // access and referesh token
    // send cookie

    const {email,username,password} =req.body
    if(!username && !email)
    {
        throw new ApiError(400,"Username or email is required")
    }

    const user=await User.findOne({
        $or:[{username},{email}]
    })

    if(!user)
    {
        throw new ApiError(404,"User not found ! please register first")
    }

    const isPasswordValid=await user.isPasswordCorrect(password)

    if(!isPasswordValid)
    {
        throw new ApiError(401,"Invalid user credentials")
    }

    const {accessToken,refreshToken}=await generateAccessAndRefereshTokens(user._id)

    const loggedInUser=await User.findById(user._id).select(
        "-password -refreshToken"
    )

    return res.status(200)
    .cookie("accessToken",accessToken,cookieOptions)
    .cookie("refreshToken",refreshToken,cookieOptions)
    .json(
        new ApiResponse(
            200,
            {
                user:loggedInUser,accessToken,refreshToken
            },
            "User logged In Successfully"
        )
    )

})

const loggoutUser=asyncHandler(async(req,res)=> {
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $unset:{
                refreshToken:1,
            }
        },
        {
            new:true
        }
    )

    return res.status(200)
    .clearCookie("accessToken",cookieOptions)
    .clearCookie("refreshToken",cookieOptions)
    .json(new ApiResponse(200,{},"User loggout"))

})

const refreshAccessToken=asyncHandler(async(req,res) => {
    const incomingRefreshToken=req.cookies.refreshToken || req.body.refreshToken

    if(!incomingRefreshToken)
    {
        throw new ApiError(401,"Unauthorized request")
    }

    try {
        const decodedToken=jwt.verify(incomingRefreshToken,process.env.REFRESH_TOKEN_SECRET)
    
        const user=await User.findById(decodedToken?._id)
    
        if(!user)
        {
            throw new ApiError(401,"Invalid Refresh Token")
        }
        
        if(incomingRefreshToken!==user?.refreshToken)
        {
            throw new ApiError(401,"Refresh Token is expired or used")    
        }
    
        const {accessToken,newRefreshToken}=await generateAccessAndRefereshTokens(user._id)

        return res.status(200)
        .cookie("accessToken",accessToken,cookieOptions)
        .cookie("refreshToken",newRefreshToken,cookieOptions)
        .json(
            new ApiResponse(
                200,
                {accessToken,refreshToken:newRefreshToken},
                "Access Token refreshed"
            )
        )
    } catch (error) {
        throw new ApiError(401,error?.message || "Invalid refresh token")
    }

})

const changeCurrentPassword=asyncHandler(async(req,res) => {
    const {oldPassword,newPassword}=req.body

    const user=await User.findById(req.user?._id)

    if(!user)
    {
        throw new ApiError(404,"user not found")
    }

    const isPasswordValid=await user.isPasswordCorrect(oldPassword)

    if(!isPasswordValid)
    {
        throw new ApiError(400,"Invalid old password")
    }

    user.password=newPassword
    await user.save({validateBeforeSave:false})

    return res.status(200)
    .json(new ApiResponse(200,{},"Password Changed successfully"))
})

const getCurrentUser=asyncHandler(async(req,res) => {
    return res.status(200)
    .json(new ApiResponse(200,req.user,"Current user fetched successfuly"))
})

const updateAccountDetails=asyncHandler(async(req,res) => {
    const {fullName,email}=req.body
    if(!fullName && !email)
    {
        throw new ApiError(400,"No change is made")
    }
    const updateField={};
    if(fullName) updateField.fullName=fullName;
    if(email) updateField.email=email;

    const user=await User.findByIdAndUpdate(req.user?._id,
        {
            $set:updateField
        },
        {
            new:true
        }
    ).select("-password")

    return res.status(200)
    .json(new ApiResponse(200,user,"Account details updated successfully"))

})

const updateUserAvatar =asyncHandler(async(req,res) => {
    const avatarLocalPath=req.file?.path
    if(!avatarLocalPath)
    {
        throw new ApiError(400,"Avatar file is missing")
    }
    
    const avatar=await uploadOnCloudinary(avatarLocalPath)
    
    if(!avatar.secure_url)
    {
        throw new ApiError(400,"Error while uploading on avatar")
    }

    let oldAvatar=req.user?.avatar;

    const user=await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set:{
                avatar:avatar.secure_url
            }
        },
        {new:true}
    ).select("-password")

    const deleteSuccessfull= await deleteOnCloudinary(oldAvatar);

    return res.status(200)
    .json(new ApiResponse(200,user,"Avatar is updated successfully"))
})

const updateUserCoverImage =asyncHandler(async(req,res) => {
    const coverImageLocalPath=req.file?.path
    if(!coverImageLocalPath)
    {
        throw new ApiError(400,"cover image file is missing")
    }
    
    let oldCoverImage=req.user?.coverImage;

    const coverImage=await uploadOnCloudinary(coverImageLocalPath)
    
    if(!coverImage?.secure_url)
    {
        throw new ApiError(400,"Error while uploading on cover image")
    }

    const user=await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set:{
                coverImage:coverImage.secure_url
            }
        },
        {new:true}
    ).select("-password")

    const deleteSuccessfull= await deleteOnCloudinary(oldCoverImage);

    return res.status(200)
    .json(new ApiResponse(200,user,"cover image is updated successfully"))
})

const getUserChannelProfile=asyncHandler(async(req,res) => {
    const {username}=req.params
    if(!username?.trim())
    {
        throw new ApiError(400,"username is missing")
    }

    const channel=await User.aggregate([
        {
            $match:{
                username:username?.toLowerCase()
            }
        },
        {
            $lookup:{
                from:"subscriptions",
                localField:"_id",
                foreignField:"channel",
                as:"subscribers"
            }
        },
        {
            $lookup:{
                from:"subscriptions",
                localField:"_id",
                foreignField:"subscriber",
                as:"subscribedTo"
            }
        },
        {
            $addFields:{
                subscribersCount:{
                    $size:{
                        $setUnion:["$subscribers.subscriber",[]]
                    }
                },
                channelsSubcribedToCount:{
                    $size:{
                        $setUnion:["$subscribedTo.channel",[]]
                    }
                },
                isSubscribed:{
                    $cond:{
                        if:{$in:[req.user?._id,"$subscribers.subscriber"]},
                        then:true,
                        else:false,
                    }
                }
            }
        },
        {
            $project:{
                fullName:1,
                username:1,
                subscribersCount:1,
                channelsSubcribedToCount:1,
                isSubscribed:1,
                avatar:1,
                coverImage:1,
                email:1,
            }
        }
    ])

    console.log("channel(getchannelinfo):",channel)

    if(!channel?.length)
    {
        throw new ApiError(404,"Channel does not exist")
    }

    return res.status(200)
    .json(new ApiResponse(200,channel[0],"User channel fetched successfully"))

})

const getChannelVideos = asyncHandler(async (req, res) => {
    const { username } = req.params
    if(!username?.trim())
    {
        throw new ApiError(400,"username is missing")
    }

    const channel = await User.findOne({ username: username.toLowerCase() }).select("_id")
    if(!channel)
    {
        throw new ApiError(404,"Channel does not exist")
    }

    const videos = await Video.find({
        owner: channel._id,
        isPublished: true,
    })
        .sort({ createdAt: -1 })
        .select("videoFile thumbnail title description duration views createdAt")

    return res.status(200)
        .json(new ApiResponse(200,videos,"Channel videos fetched successfully"))
})

const getWatchHistory= asyncHandler(async(req,res) => {
    const user=await User.aggregate([
        {
            $match:{
                _id:new mongoose.Types.ObjectId(req.user._id)
            }
        },
        {
            $lookup:{
                from:"videos",
                localField:"watchHistory",
                foreignField:"_id",
                as:"watchHistory",
                pipeline:[
                    {
                        $lookup:{
                            from:"users",
                            localField:"owner",
                            foreignField:"_id",
                            as:"owner",
                            pipeline:[
                                {
                                    $project:{
                                        fullName:1,
                                        username:1,
                                        avatar:1,
                                    }
                                }
                            ]
                        }
                    },
                    {
                        $addFields:{
                            owner:{
                                $first:"$owner"
                            }
                        }
                    }
                ]
            }
        }
    ])

    return res.status(200)
    .json(new ApiResponse(200,user[0].watchHistory,"watch history fetched "))
})

export {
    registerUser,
    loginUser,
    loggoutUser,
    refreshAccessToken,
    changeCurrentPassword,
    getCurrentUser,
    updateAccountDetails,
    updateUserAvatar,
    updateUserCoverImage,
    getUserChannelProfile,
    getChannelVideos,
    getWatchHistory,
}