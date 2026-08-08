import { v2 as cloudinary } from "cloudinary";
import multer from "multer";
import fs from 'fs'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const uploadFileToCloudinary = async (file) => {
  if (!file) throw new Error("Required File");
  try {
    const options = {
      resource_type: file.mimetype.startsWith("video") ? "video" : "image",
    };

    const uploader = file.mimetype.startsWith("video")
      ? cloudinary.uploader.upload_large
      : cloudinary.uploader.upload;

    return new Promise((resolve, reject) => {
      uploader(file.path, options, (error, result) => {
        fs.unlink(file.path, (unlinkError) => {
          if(unlinkError) {
            console.log(unlinkError)
          }
        })
        if (error) {
          return reject(error);
        }
        resolve(result);
      });
    });
  } catch (error) {
    console.log(error);
    throw error;
  }
};

const multerMiddleware = multer({ dest: "uploads/" }).single("media");

export { uploadFileToCloudinary, multerMiddleware };
