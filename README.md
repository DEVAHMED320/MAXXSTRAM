<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/39c92477-4fea-4997-b176-450ceff21f93

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`


---

## 🗄️ MongoDB Integration

This project now supports MongoDB as the database backend!

### Quick Setup:

1. **Install MongoDB** (choose one):
   - Local: Download from https://www.mongodb.com/try/download/community
   - Cloud: Use MongoDB Atlas (free tier available)

2. **Configure .env**:
   ```env
   MONGODB_URI=mongodb://localhost:27017/maxxstram
   # Or for Atlas:
   # MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/maxxstram
   ```

3. **Migrate existing data**:
   ```bash
   npm run migrate
   ```

4. **Run the app**:
   ```bash
   npm run dev
   ```

### 📚 Documentation:

- **Quick Start**: See [START_MONGODB.md](START_MONGODB.md)
- **Detailed Guide**: See [MONGODB_SETUP.md](MONGODB_SETUP.md)

### Features:
- ✅ Automatic migration from JSON to MongoDB
- ✅ All data models (Users, Plans, Orders, Chats, etc.)
- ✅ Translation caching
- ✅ Visitor tracking
- ✅ Maintains backward compatibility

---

