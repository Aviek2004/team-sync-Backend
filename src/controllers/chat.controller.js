const {
  getPeopleService,
  getConversationsService,
  createConversationService,
  addMembersService,
  getMessagesService,
  sendMessageService,
  markAsReadService,
} = require("../services/chat.service");
const { openStream } = require("../config/chatEvents");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");

// tells the browser about new messages the moment they are sent
const streamController = (req, res) => openStream(req.employee._id, req, res);

const getPeopleController = asyncHandler(async (req, res) => {
  const people = await getPeopleService(req.employee._id);

  res.status(200).json(new ApiResponse(200, "People fetched", people));
});

const getConversationsController = asyncHandler(async (req, res) => {
  const conversations = await getConversationsService(req.employee._id);

  res
    .status(200)
    .json(new ApiResponse(200, "Conversations fetched", conversations));
});

const createConversationController = asyncHandler(async (req, res) => {
  const conversation = await createConversationService(
    req.body,
    req.employee._id
  );

  res
    .status(201)
    .json(new ApiResponse(201, "Conversation opened", conversation));
});

const addMembersController = asyncHandler(async (req, res) => {
  const conversation = await addMembersService(
    req.params.id,
    req.body?.members,
    req.employee._id
  );

  res.status(200).json(new ApiResponse(200, "Members added", conversation));
});

const getMessagesController = asyncHandler(async (req, res) => {
  const result = await getMessagesService(
    req.params.id,
    req.query,
    req.employee._id
  );

  res.status(200).json(new ApiResponse(200, "Messages fetched", result));
});

const sendMessageController = asyncHandler(async (req, res) => {
  const message = await sendMessageService(
    req.params.id,
    req.body?.text,
    req.employee
  );

  res.status(201).json(new ApiResponse(201, "Message sent", message));
});

const markAsReadController = asyncHandler(async (req, res) => {
  await markAsReadService(req.params.id, req.employee._id);

  res.status(200).json(new ApiResponse(200, "Conversation read"));
});

module.exports = {
  streamController,
  getPeopleController,
  getConversationsController,
  createConversationController,
  addMembersController,
  getMessagesController,
  sendMessageController,
  markAsReadController,
};
