const { Router } = require("express")
const { adminLogin, adminLogout, adminChangePAssword } = require("../controller/auth.controller")
const router = Router()

router
    .post("/admin/signin", adminLogin)
    .post("/admin/signout", adminLogout)
    .post("/admin/change-password", adminChangePAssword)
module.exports = router