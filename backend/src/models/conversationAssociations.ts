import { Conversation } from "./Conversation";
import { ConversationMessage } from "./ConversationMessage";
import { User } from "./User";

User.hasMany(Conversation, {
  foreignKey: "userId",
  as: "startedConversations",
});

Conversation.belongsTo(User, {
  foreignKey: "userId",
  as: "user",
});

User.hasMany(Conversation, {
  foreignKey: "creatorId",
  as: "creatorConversations",
});

Conversation.belongsTo(User, {
  foreignKey: "creatorId",
  as: "creator",
});

Conversation.hasMany(ConversationMessage, {
  foreignKey: "conversationId",
  as: "messages",
});

ConversationMessage.belongsTo(Conversation, {
  foreignKey: "conversationId",
  as: "conversation",
});

User.hasMany(ConversationMessage, {
  foreignKey: "senderId",
  as: "sentMessages",
});

ConversationMessage.belongsTo(User, {
  foreignKey: "senderId",
  as: "sender",
});
