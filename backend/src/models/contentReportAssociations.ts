import { ContentReport } from "./ContentReport";
import { User } from "./User";

User.hasMany(ContentReport, {
  foreignKey: "reporterId",
  as: "submittedReports",
});

ContentReport.belongsTo(User, {
  foreignKey: "reporterId",
  as: "reporter",
});

User.hasMany(ContentReport, {
  foreignKey: "reviewedByUserId",
  as: "reviewedContentReports",
});

ContentReport.belongsTo(User, {
  foreignKey: "reviewedByUserId",
  as: "reviewedBy",
});
