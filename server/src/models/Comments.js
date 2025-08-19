import mongoose from "mongoose";

const commentsSchema = new mongoose.Schema({});

const Comments = mongoose.model("Comments", commentsSchema);

export default Comments;