
import mongoose from "mongoose";

const listSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60
    },
    color: {
      type: String,
      default: "#6366f1"
    }
  },
  { timestamps: true }
);

listSchema.index({ userId: 1, name: 1 });

const List = mongoose.model("List", listSchema);

export default List;
