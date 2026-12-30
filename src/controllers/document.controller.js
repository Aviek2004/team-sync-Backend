const {
  getDocumentsService,
  createDocumentService,
  updateDocumentService,
  deleteDocumentService,
  getDocumentFileService,
} = require("../services/document.service");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");

const getDocumentsController = asyncHandler(async (req, res) => {
  const result = await getDocumentsService(req.query, req.employee);

  res.status(200).json(new ApiResponse(200, "Documents fetched", result));
});

const createDocumentController = asyncHandler(async (req, res) => {
  const document = await createDocumentService(req.body, req.file, req.employee);

  res.status(201).json(new ApiResponse(201, "Document uploaded", document));
});

const updateDocumentController = asyncHandler(async (req, res) => {
  const document = await updateDocumentService(
    req.params.id,
    req.body,
    req.employee
  );

  res.status(200).json(new ApiResponse(200, "Document updated", document));
});

const deleteDocumentController = asyncHandler(async (req, res) => {
  await deleteDocumentService(req.params.id, req.employee);

  res.status(200).json(new ApiResponse(200, "Document deleted"));
});

const downloadDocumentController = asyncHandler(async (req, res, next) => {
  const { document, stream } = await getDocumentFileService(
    req.params.id,
    req.employee
  );

  // always a download, so an uploaded file never runs as a page of this server
  res.attachment(document.fileName);
  res.set({
    "Content-Type": "application/octet-stream",
    "Content-Length": document.size,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, no-store",
  });

  stream.on("error", () => {
    if (res.headersSent) return res.destroy();
    res.removeHeader("Content-Length");
    res.removeHeader("Content-Disposition");
    next(new ApiError(404, "The file of this document is missing"));
  });
  res.on("close", () => stream.destroy());
  stream.pipe(res);
});

module.exports = {
  getDocumentsController,
  createDocumentController,
  updateDocumentController,
  deleteDocumentController,
  downloadDocumentController,
};
