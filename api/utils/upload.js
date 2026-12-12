const multer = require('multer')

module.exports=multer({storage:multer.diskStorage({}) }).single('hero')
//                                                               ☝️from frontend really important