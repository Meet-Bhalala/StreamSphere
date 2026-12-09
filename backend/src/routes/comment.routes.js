import { Router } from 'express';
import {
    addComment,
    deleteComment,
    getCommentedVideos,
    getVideoComments,
    updateComment,
} from "../controllers/comment.controller.js"
import {verifyJWT} from "../middlewares/auth.middleware.js"

const router = Router();

router.route("/user/videos").get(verifyJWT, getCommentedVideos);
router.route("/:videoId").get(getVideoComments).post(verifyJWT, addComment);
router.route("/c/:commentId").delete(verifyJWT, deleteComment).patch(verifyJWT, updateComment);

export default router