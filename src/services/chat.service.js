const mongoose = require("mongoose");
const Conversation = require("../models/conversation.model");
const Message = require("../models/message.model");
const Employee = require("../models/employee.Model");
const ApiError = require("../utils/ApiError");
const { notifyMembers } = require("../config/chatEvents");

const PERSON_FIELDS = "name email avatar role";
const MAX_MESSAGE_LENGTH = 2000;
const FORMER_EMPLOYEE = { _id: null, name: "Former employee" };

// only members can see that a conversation exists
const findConversation = async (conversationId, empId) => {
  const conversation =
    mongoose.isValidObjectId(conversationId) &&
    (await Conversation.findOne({ _id: conversationId, members: empId }));

  if (!conversation) throw new ApiError(404, "Conversation not found");

  return conversation;
};

const checkMembers = async (members) => {
  if (
    !Array.isArray(members) ||
    !members.length ||
    !members.every((id) => typeof id === "string" && mongoose.isValidObjectId(id))
  ) {
    throw new ApiError(400, "Choose at least one person");
  }

  const ids = [...new Set(members)];
  const found = await Employee.countDocuments({
    _id: { $in: ids },
    status: "active",
  });

  if (found !== ids.length) {
    throw new ApiError(400, "Some of the selected people are not available");
  }

  return ids;
};

const formatMessage = (message) => ({
  _id: message._id,
  text: message.text,
  sender: message.sender || FORMER_EMPLOYEE,
  createdAt: message.createdAt,
});

// a conversation as one member sees it
const formatConversation = async (conversation, empId) => {
  await conversation.populate("members", PERSON_FIELDS);

  const ownId = String(empId);
  const other = conversation.members.find(
    (member) => String(member._id) !== ownId
  );
  const readAt = conversation.readAt.get(ownId);

  const unreadCount = await Message.countDocuments({
    conversation: conversation._id,
    sender: { $ne: empId },
    ...(readAt && { createdAt: { $gt: readAt } }),
  });

  return {
    _id: conversation._id,
    isGroup: conversation.isGroup,
    name: conversation.isGroup
      ? conversation.name
      : (other || FORMER_EMPLOYEE).name,
    avatar: conversation.isGroup ? "" : other?.avatar || "",
    members: conversation.members,
    lastMessage: conversation.lastMessage?.createdAt
      ? {
          text: conversation.lastMessage.text,
          createdAt: conversation.lastMessage.createdAt,
        }
      : null,
    unreadCount,
    updatedAt: conversation.updatedAt,
  };
};

const getPeopleService = async (empId) =>
  Employee.find({ _id: { $ne: empId }, status: "active" })
    .select(PERSON_FIELDS)
    .sort({ name: 1 });

const getConversationsService = async (empId) => {
  const conversations = await Conversation.find({ members: empId }).sort({
    updatedAt: -1,
  });

  return Promise.all(
    conversations.map((conversation) => formatConversation(conversation, empId))
  );
};

const createConversationService = async (data, empId) => {
  const ownId = String(empId);
  const isGroup = data?.isGroup === true;
  const others = (await checkMembers(data?.members)).filter(
    (id) => id !== ownId
  );

  if (!others.length) throw new ApiError(400, "Choose at least one person");

  let conversation;

  if (isGroup) {
    const name = typeof data.name === "string" ? data.name.trim() : "";
    if (!name) throw new ApiError(400, "Group name is required");
    if (name.length > 80) throw new ApiError(400, "Group name is too long");

    conversation = await Conversation.create({
      name,
      isGroup: true,
      members: [ownId, ...others],
      createdBy: empId,
    });
  } else {
    if (others.length !== 1) {
      throw new ApiError(400, "A direct chat is with one person");
    }

    const directKey = [ownId, others[0]].sort().join("-");
    const open = () => Conversation.findOne({ directKey });

    conversation = await open();
    if (!conversation) {
      try {
        conversation = await Conversation.create({
          members: [ownId, others[0]],
          createdBy: empId,
          directKey,
        });
      } catch (error) {
        // the other person started the same chat at the same moment
        if (error.code !== 11000) throw error;
        conversation = await open();
      }
    }
  }

  notifyMembers(conversation.members, conversation._id);

  return formatConversation(conversation, empId);
};

const addMembersService = async (conversationId, members, empId) => {
  const conversation = await findConversation(conversationId, empId);

  if (!conversation.isGroup) {
    throw new ApiError(400, "People can only be added to a group");
  }

  const ids = await checkMembers(members);
  const updated = await Conversation.findByIdAndUpdate(
    conversation._id,
    { $addToSet: { members: { $each: ids } } },
    { returnDocument: "after" }
  );

  notifyMembers(updated.members, updated._id);

  return formatConversation(updated, empId);
};

// newest page first, "before" is the oldest message the browser already has
const getMessagesService = async (conversationId, query, empId) => {
  await findConversation(conversationId, empId);

  const limit = Math.min(Math.max(Number(query.limit) || 30, 1), 100);
  const filter = { conversation: conversationId };

  if (query.before) {
    if (!mongoose.isValidObjectId(query.before)) {
      throw new ApiError(400, "Invalid message id");
    }
    filter._id = { $lt: query.before };
  }

  // one extra shows whether there are older messages
  const messages = await Message.find(filter)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .populate("sender", "name avatar");

  return {
    messages: messages.slice(0, limit).reverse().map(formatMessage),
    hasMore: messages.length > limit,
  };
};

const sendMessageService = async (conversationId, text, employee) => {
  const conversation = await findConversation(conversationId, employee._id);

  const cleanText = typeof text === "string" ? text.trim() : "";
  if (!cleanText) throw new ApiError(400, "Message is empty");
  if (cleanText.length > MAX_MESSAGE_LENGTH) {
    throw new ApiError(
      400,
      `A message can have at most ${MAX_MESSAGE_LENGTH} characters`
    );
  }

  const message = await Message.create({
    conversation: conversation._id,
    sender: employee._id,
    text: cleanText,
  });

  const updated = await Conversation.findByIdAndUpdate(
    conversation._id,
    {
      lastMessage: {
        text: cleanText,
        sender: employee._id,
        createdAt: message.createdAt,
      },
    },
    { returnDocument: "after" }
  );

  notifyMembers(updated.members, updated._id);

  return formatMessage({
    ...message.toObject(),
    sender: {
      _id: employee._id,
      name: employee.name,
      avatar: employee.avatar,
    },
  });
};

const markAsReadService = async (conversationId, empId) => {
  const conversation = await findConversation(conversationId, empId);

  // reading must not move the conversation to the top of the list
  await Conversation.updateOne(
    { _id: conversation._id },
    { $set: { [`readAt.${empId}`]: new Date() } },
    { timestamps: false }
  );

  return null;
};

module.exports = {
  getPeopleService,
  getConversationsService,
  createConversationService,
  addMembersService,
  getMessagesService,
  sendMessageService,
  markAsReadService,
};
