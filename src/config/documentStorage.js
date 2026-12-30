const mongoose = require("mongoose");

// Employee documents are private, so they are kept in MongoDB (GridFS) and not
// on ImageKit, where everyone who has the link can open a file.
const getBucket = () =>
  new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: "documentFiles",
  });

const saveFile = (buffer, fileName) =>
  new Promise((resolve, reject) => {
    const stream = getBucket().openUploadStream(fileName);
    stream.on("error", reject);
    stream.on("finish", () => resolve(stream.id));
    stream.end(buffer);
  });

const openFile = (fileId) => getBucket().openDownloadStream(fileId);

const deleteFile = (fileId) => getBucket().delete(fileId);

module.exports = { saveFile, openFile, deleteFile };
