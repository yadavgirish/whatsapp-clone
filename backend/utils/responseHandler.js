const response = (res, statusCode, message, data=null) => {
    if(!res) {
        return console.log("Response object is null")
    }
    const responseObject = {
        status: statusCode >= 200 && statusCode < 300 ? "success": "error",
        message,
        data
    }
    return res.status(statusCode).json(responseObject)
}

export default response