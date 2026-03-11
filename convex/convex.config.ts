import { defineApp } from "convex/server";
import youtubeMetadata from "convex-youtube-cache/convex.config";

const app = defineApp();
app.use(youtubeMetadata);

export default app;
