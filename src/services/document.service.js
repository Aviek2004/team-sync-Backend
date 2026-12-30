const path = require("path");
const mongoose = require("mongoose");
const Document = require("../models/document.model");
const Employee = require("../models/employee.Model");
const ApiError = require("../utils/ApiError");
const {
  saveFile,
  openFile,
  deleteFile,
} = require("../config/documentStorage");

const CATEGORIES = Document.schema.path("category").enumValues;
const STATUSES = Document.schema.path("status").enumValues;

const SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  name: { name: 1 },
};

const isAdmin = (employee) => employee.role === "admin";

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const populateDocument = (document) =>
  document.populate("employee", "name email");

// employees can only reach their own documents
const findDocument = async (documentId, employee) => {
  const document =
    mongoose.isValidObjectId(documentId) &&
    (await Document.findOne({
      _id: documentId,
      ...(!isAdmin(employee) && { employee: employee._id }),
    }));

  if (!document) throw new ApiError(404, "Document not found");

  return document;
};

// takes only the known fields from the request and checks them
const readFields = (data = {}) => {
  const fields = {};

  if (data.name !== undefined) {
    fields.name = String(data.name).trim();
    if (!fields.name) throw new ApiError(400, "Document name is required");
    if (fields.name.length > 150) {
      throw new ApiError(400, "Document name is too long");
    }
  }

  if (data.category !== undefined) {
    if (!CATEGORIES.includes(data.category)) {
      throw new ApiError(400, "Choose a category");
    }
    fields.category = data.category;
  }

  if (data.status !== undefined) {
    if (!STATUSES.includes(data.status)) throw new ApiError(400, "Invalid status");
    fields.status = data.status;
  }

  if (data.description !== undefined) {
    fields.description = String(data.description).trim();
    if (fields.description.length > 500) {
      throw new ApiError(400, "Description is too long");
    }
  }

  return fields;
};

const countBy = (groups, field, values) =>
  Object.fromEntries(
    values.map((value) => [
      value,
      groups
        .filter((group) => group._id[field] === value)
        .reduce((sum, group) => sum + group.count, 0),
    ])
  );

const getDocumentsService = async (query, employee) => {
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 100);
  const scope = isAdmin(employee) ? {} : { employee: employee._id };
  const filter = { ...scope };

  if (CATEGORIES.includes(query.category)) filter.category = query.category;
  if (STATUSES.includes(query.status)) filter.status = query.status;

  if (typeof query.search === "string" && query.search.trim()) {
    const search = new RegExp(escapeRegex(query.search.trim()), "i");
    const owners = isAdmin(employee)
      ? await Employee.find({ name: search }).distinct("_id")
      : [];
    filter.$or = [{ name: search }, { employee: { $in: owners } }];
  }

  const [documents, total, groups] = await Promise.all([
    Document.find(filter)
      .populate("employee", "name email")
      .sort({ ...(SORTS[query.sort] || SORTS.newest), _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Document.countDocuments(filter),
    // the totals ignore the filters
    Document.aggregate([
      { $match: scope },
      {
        $group: {
          _id: { status: "$status", category: "$category" },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  return {
    documents,
    statusCounts: countBy(groups, "status", STATUSES),
    categoryCounts: countBy(groups, "category", CATEGORIES),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const createDocumentService = async (data, file, employee) => {
  const fields = readFields({
    name: data?.name || file.originalname,
    category: data?.category ?? "",
    description: data?.description,
    // only an admin decides about the approval
    status: isAdmin(employee) ? data?.status : undefined,
  });

  let owner = employee._id;
  if (isAdmin(employee)) {
    owner = data?.employee;
    if (
      typeof owner !== "string" ||
      !mongoose.isValidObjectId(owner) ||
      !(await Employee.exists({ _id: owner }))
    ) {
      throw new ApiError(400, "Choose an employee");
    }
  }

  const fileId = await saveFile(file.buffer, file.originalname);

  try {
    const document = await Document.create({
      ...fields,
      employee: owner,
      uploadedBy: employee._id,
      fileId,
      fileName: file.originalname,
      type: path.extname(file.originalname).slice(1).toUpperCase(),
      size: file.size,
    });
    return await populateDocument(document);
  } catch (error) {
    await deleteFile(fileId).catch(() => {});
    throw error;
  }
};

const updateDocumentService = async (documentId, data, employee) => {
  const document = await findDocument(documentId, employee);

  document.set(readFields(data));
  await document.save();

  return populateDocument(document);
};

const deleteDocumentService = async (documentId, employee) => {
  const document = await findDocument(documentId, employee);

  // after the review it is part of the company's records
  if (
    !isAdmin(employee) &&
    (document.status !== "Pending" ||
      !document.uploadedBy.equals(employee._id))
  ) {
    throw new ApiError(403, "Only an administrator can delete this document");
  }

  await document.deleteOne();
  await deleteFile(document.fileId).catch((error) =>
    console.log("document file could not be deleted", error)
  );

  return null;
};

const getDocumentFileService = async (documentId, employee) => {
  const document = await findDocument(documentId, employee);

  return { document, stream: openFile(document.fileId) };
};

module.exports = {
  getDocumentsService,
  createDocumentService,
  updateDocumentService,
  deleteDocumentService,
  getDocumentFileService,
};
