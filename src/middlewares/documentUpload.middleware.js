const path = require("path");
const multer = require("multer");
const ApiError = require("../utils/ApiError");

const MAX_SIZE = 10 * 1024 * 1024;

const PDF = [0x25, 0x50, 0x44, 0x46];
const PNG = [0x89, 0x50, 0x4e, 0x47];
const JPG = [0xff, 0xd8, 0xff];
const ZIP = [0x50, 0x4b, 0x03, 0x04]; // docx and xlsx
const OLE = [0xd0, 0xcf, 0x11, 0xe0]; // doc and xls

// how a file of each type starts, the browser's own type can't be trusted
const SIGNATURES = {
  ".pdf": PDF,
  ".png": PNG,
  ".jpg": JPG,
  ".jpeg": JPG,
  ".docx": ZIP,
  ".xlsx": ZIP,
  ".doc": OLE,
  ".xls": OLE,
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE, files: 1 },
}).single("file");

const documentUpload = (req, res, next) => {
  upload(req, res, (error) => {
    if (error?.code === "LIMIT_FILE_SIZE") {
      return next(new ApiError(413, "The file is larger than 10 MB"));
    }
    if (error) return next(new ApiError(400, "The file could not be read"));
    if (!req.file) return next(new ApiError(400, "Choose a file"));

    // multer reads file names as latin1
    req.file.originalname = path.basename(
      Buffer.from(req.file.originalname, "latin1").toString("utf8")
    );

    const extension = path.extname(req.file.originalname).toLowerCase();
    const signature = SIGNATURES[extension];

    if (!signature?.every((byte, index) => req.file.buffer[index] === byte)) {
      return next(
        new ApiError(400, "Only PDF, Word, Excel, PNG and JPG files are allowed")
      );
    }

    next();
  });
};

module.exports = documentUpload;
