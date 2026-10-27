import { Transaction } from "sequelize";
import { ContentReport } from "../../models/ContentReport";
import { Conversation } from "../../models/Conversation";
import { ConversationMessage } from "../../models/ConversationMessage";
import { CreatorFollow } from "../../models/CreatorFollow";
import { ModelComment } from "../../models/ModelComment";
import { ModelFavorite } from "../../models/ModelFavorite";
import { ModelLike } from "../../models/ModelLike";
import { UserBlock } from "../../models/UserBlock";
import type { User } from "../../models/User";
import {
  DEMO_BLOCKS,
  DEMO_COMMENTS,
  DEMO_CONVERSATIONS,
  DEMO_FAVORITES,
  DEMO_FOLLOWS,
  DEMO_LIKES,
  DEMO_REPORTS,
  type DemoReportTarget,
} from "./fixtures";
import {
  audit,
  daysAgo,
  MINUTE_IN_MS,
  notify,
  usersById,
  type DemoModels,
  type DemoUsers,
} from "./helpers";

interface SeededConversation {
  conversation: Conversation;
  messages: ConversationMessage[];
}

const seedFollows = async (users: DemoUsers, transaction: Transaction) => {
  for (const [followerKey, creatorKey, days] of DEMO_FOLLOWS) {
    const follower = users[followerKey];
    const creator = users[creatorKey];
    const at = daysAgo(days, 19);

    await CreatorFollow.create(
      { followerId: follower.id, creatorId: creator.id, createdAt: at },
      { transaction },
    );
    await notify(
      {
        recipient: creator,
        actor: follower,
        type: "new_follower",
        entityType: "creator",
        entityId: creator.id,
        at,
      },
      transaction,
    );
  }
};

const seedReactions = async (
  users: DemoUsers,
  models: DemoModels,
  transaction: Transaction,
) => {
  for (const [userKey, modelKey, days] of DEMO_LIKES) {
    await ModelLike.create(
      {
        userId: users[userKey].id,
        digitalModelId: models[modelKey].model.id,
        createdAt: daysAgo(days, 20),
      },
      { transaction },
    );
  }

  for (const [userKey, modelKey, days] of DEMO_FAVORITES) {
    await ModelFavorite.create(
      {
        userId: users[userKey].id,
        digitalModelId: models[modelKey].model.id,
        createdAt: daysAgo(days, 20),
      },
      { transaction },
    );
  }
};

const seedComments = async (
  users: DemoUsers,
  models: DemoModels,
  transaction: Transaction,
) => {
  const byId = usersById(users);
  const comments: Record<string, ModelComment> = {};

  for (const demo of DEMO_COMMENTS) {
    const { model } = models[demo.model];
    const author = users[demo.author];
    const at = daysAgo(demo.daysAgo, demo.hour ?? 12);
    const hiddenAt = demo.hidden ? daysAgo(demo.hidden.daysAgo, 17) : null;

    const comment = await ModelComment.create(
      {
        digitalModelId: model.id,
        authorId: author.id,
        body: demo.body,
        status: demo.hidden ? "hidden" : "active",
        moderatedByUserId: demo.hidden ? users[demo.hidden.by].id : null,
        moderationReason: demo.hidden?.reason ?? null,
        hiddenAt,
        deletedAt: null,
        createdAt: at,
        updatedAt: hiddenAt ?? at,
      },
      { transaction, silent: true },
    );
    comments[demo.key] = comment;

    const seller = byId.get(model.sellerId);

    if (seller && seller.id !== author.id) {
      await notify(
        {
          recipient: seller,
          actor: author,
          type: "new_comment",
          entityType: "model_comment",
          entityId: comment.id,
          data: { digitalModelId: model.id },
          at,
        },
        transaction,
      );
    }

    if (demo.hidden && hiddenAt) {
      await notify(
        {
          recipient: author,
          actor: users[demo.hidden.by],
          type: "comment_hidden",
          entityType: "model_comment",
          entityId: comment.id,
          data: { digitalModelId: model.id, reason: demo.hidden.reason },
          at: hiddenAt,
        },
        transaction,
      );
    }
  }

  return comments;
};

const seedConversations = async (
  users: DemoUsers,
  models: DemoModels,
  transaction: Transaction,
) => {
  const conversations: Record<string, SeededConversation> = {};

  for (const demo of DEMO_CONVERSATIONS) {
    const user = users[demo.user];
    const creator = users[demo.creator];
    const times = demo.messages.map((message) =>
      daysAgo(message.daysAgo, message.hour, message.minute ?? 0),
    );

    const conversation = await Conversation.create(
      {
        userId: user.id,
        creatorId: creator.id,
        digitalModelId: demo.model ? models[demo.model].model.id : null,
        lastMessageAt: times[times.length - 1],
        createdAt: times[0],
        updatedAt: times[times.length - 1],
      },
      { transaction, silent: true },
    );

    const messages: ConversationMessage[] = [];

    for (const [index, demoMessage] of demo.messages.entries()) {
      const sender = demoMessage.from === "user" ? user : creator;
      const recipient = demoMessage.from === "user" ? creator : user;
      const at = times[index];

      const message = await ConversationMessage.create(
        {
          conversationId: conversation.id,
          senderId: sender.id,
          body: demoMessage.body,
          readAt: demoMessage.unread
            ? null
            : new Date(at.getTime() + 30 * MINUTE_IN_MS),
          deletedAt: null,
          createdAt: at,
        },
        { transaction },
      );
      messages.push(message);

      if (demoMessage.unread) {
        await notify(
          {
            recipient,
            actor: sender,
            type: "new_message",
            entityType: "conversation_message",
            entityId: message.id,
            data: { conversationId: conversation.id },
            at,
            read: false,
          },
          transaction,
        );
      }
    }

    conversations[demo.key] = { conversation, messages };
  }

  return conversations;
};

const seedBlocks = async (users: DemoUsers, transaction: Transaction) => {
  for (const [blockerKey, blockedKey, days] of DEMO_BLOCKS) {
    await UserBlock.create(
      {
        blockerId: users[blockerKey].id,
        blockedId: users[blockedKey].id,
        createdAt: daysAgo(days, 8),
      },
      { transaction },
    );
  }
};

const resolveTarget = (
  target: DemoReportTarget,
  reporter: User,
  models: DemoModels,
  comments: Record<string, ModelComment>,
  conversations: Record<string, SeededConversation>,
) => {
  if (target.type === "comment") {
    return { type: target.type, id: comments[target.key].id };
  }

  if (target.type === "model") {
    return { type: target.type, id: models[target.key].model.id };
  }

  // Como na denúncia real: vale a última mensagem da outra pessoa.
  const message = conversations[target.conversation].messages
    .filter((item) => item.senderId !== reporter.id)
    .at(-1);

  if (!message) {
    throw new Error(
      `A conversa "${target.conversation}" não tem o que denunciar.`,
    );
  }

  return { type: target.type, id: message.id };
};

const seedReports = async (
  users: DemoUsers,
  models: DemoModels,
  comments: Record<string, ModelComment>,
  conversations: Record<string, SeededConversation>,
  transaction: Transaction,
) => {
  for (const demo of DEMO_REPORTS) {
    const reporter = users[demo.reporter];
    const target = resolveTarget(
      demo.target,
      reporter,
      models,
      comments,
      conversations,
    );
    const at = daysAgo(demo.daysAgo, 13);
    const reviewer = demo.review ? users[demo.review.by] : null;
    const reviewedAt = demo.review ? daysAgo(demo.review.daysAgo, 16) : null;

    const report = await ContentReport.create(
      {
        reporterId: reporter.id,
        targetType: target.type,
        targetId: target.id,
        reason: demo.reason,
        details: demo.details ?? null,
        status: demo.review?.status ?? "pending",
        reviewedByUserId: reviewer?.id ?? null,
        reviewedAt,
        resolutionNote: demo.review?.note ?? null,
        createdAt: at,
        updatedAt: reviewedAt ?? at,
      },
      { transaction, silent: true },
    );

    if (!demo.review || !reviewer || !reviewedAt) continue;

    const commentHidden =
      demo.target.type === "comment" &&
      comments[demo.target.key].status === "hidden";

    await notify(
      {
        recipient: reporter,
        actor: reviewer,
        type: "report_reviewed",
        entityType: "content_report",
        entityId: report.id,
        data: { status: demo.review.status },
        at: reviewedAt,
      },
      transaction,
    );
    await audit(
      {
        actor: reviewer,
        action:
          demo.review.status === "reviewed"
            ? "report.reviewed"
            : "report.dismissed",
        targetType: "content_report",
        targetId: report.id,
        metadata: {
          reportTargetType: target.type,
          reportTargetId: target.id,
          reason: demo.reason,
          resolutionNote: demo.review.note,
          hideContent: commentHidden,
          commentHidden,
          messageRemoved: false,
          alsoResolved: [],
        },
        at: reviewedAt,
      },
      transaction,
    );
  }
};

export const seedCommunity = async (
  users: DemoUsers,
  models: DemoModels,
  transaction: Transaction,
) => {
  await seedFollows(users, transaction);
  await seedReactions(users, models, transaction);
  const comments = await seedComments(users, models, transaction);
  const conversations = await seedConversations(users, models, transaction);
  await seedBlocks(users, transaction);
  await seedReports(users, models, comments, conversations, transaction);
};
