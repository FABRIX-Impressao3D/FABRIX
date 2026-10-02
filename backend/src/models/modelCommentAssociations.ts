import { DigitalModel } from "./DigitalModel";
import { ModelComment } from "./ModelComment";
import { User } from "./User";

DigitalModel.hasMany(ModelComment, {
  foreignKey: "digitalModelId",
  as: "comments",
});

ModelComment.belongsTo(DigitalModel, {
  foreignKey: "digitalModelId",
  as: "digitalModel",
});

User.hasMany(ModelComment, {
  foreignKey: "authorId",
  as: "modelComments",
});

ModelComment.belongsTo(User, {
  foreignKey: "authorId",
  as: "author",
});

User.hasMany(ModelComment, {
  foreignKey: "moderatedByUserId",
  as: "moderatedModelComments",
});

ModelComment.belongsTo(User, {
  foreignKey: "moderatedByUserId",
  as: "moderatedBy",
});
