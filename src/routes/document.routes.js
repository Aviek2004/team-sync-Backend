const express = require("express");
const {
  getDocumentsController,
  createDocumentController,
  updateDocumentController,
  deleteDocumentController,
  downloadDocumentController,
} = require("../controllers/document.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const roleMiddleware = require("../middlewares/role.middleware");
const documentUpload = require("../middlewares/documentUpload.middleware");

const router = express.Router();

// admins work with all documents, employees only with their own
router.use(authMiddleware);

router.get("/", getDocumentsController);
router.post("/", documentUpload, createDocumentController);
router.get("/:id/file", downloadDocumentController);
router.patch("/:id", roleMiddleware("admin"), updateDocumentController);
router.delete("/:id", deleteDocumentController);

module.exports = router;
