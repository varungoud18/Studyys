# 🎓 Studyys — AI-Powered Study Assistant for Engineering Students

**Studyys** is a study assistant web app, built as a student project, for Computer Science & Engineering (CSE) students. By uploading textbook chapters, syllabus guides, or lecture notes, students can use the **Google Gemini API** to get document explanations, generate multiple-choice quizzes and study with 3D flashcards. It also includes a prototype shared library.

---

## 🌟 Key Product Features

*   💬 **AI Academic Assistant**: Upload textbook or syllabus PDFs and ask questions. The extracted text of the whole document is sent to Gemini with the question. Page references and the confidence rating are reported by the model and are not verified.
*   📝 **Quizzes**: Generated in batches of up to 15, with Easy, Medium and Hard levels and explanations. If AI generation fails, labelled sample questions are shown for supported subjects.
*   🎴 **3D Flip Flashcards**: Generated in batches of up to 15, from a whole document or a custom topic. If AI generation fails, labelled sample cards are shown for supported topics.
*   📚 **Campus Library (prototype)**: Publishing, upvoting, filters and approval flow. Data is stored only in the browser, so it is not shared between users yet.
*   🛡️ **Moderator Panel (prototype)**: Review queue and role manager running on sample and browser-stored data. Changes are not saved to the database.
*   📊 **Academic Analytics**: Track study time distribution, quiz performance, and active subjects using responsive charts powered by Recharts.
*   🌓 **Global Dark Mode**: Responsive light/dark theme system that respects student preferences and reduces eye strain during late-night study sessions.

---

## 🛠️ Complete Workspace Directory Structure

The repository follows a clean, modular folder hierarchy:

```text
Studyys/
├── public/                 # Static assets (icons, logo, local copy of pdf.worker)
├── src/
│   ├── context/            # Global State Contexts
│   │   └── AuthContext.tsx # Manages Supabase Session, User Roles, and Mock Mode state
│   ├── layouts/            # Component Layouts
│   │   └── AppLayout.tsx   # Sidebar, Navbar, Dark Mode Toggle, and main layout container
│   ├── routes/             # Client-side Routing
│   │   └── ProtectedRoute.tsx # Route guards ensuring correct roles (Student, Moderator, Admin)
│   ├── services/           # Service Integrations & API Clients
│   │   ├── gemini.ts       # Gemini API client, simulator, & topic extractors
│   │   ├── pdfParser.ts    # PDF text extraction utilizing pdf.js web-workers
│   │   ├── subjects.ts     # Subject loading utilities
│   │   └── supabase.ts     # Supabase client instantiation
│   ├── pages/              # Primary Page Views
│   │   ├── auth/           # Login and Registration pages
│   │   ├── dashboard/      # Summary dashboard, statistics, & quick actions
│   │   ├── study/          # Core Study Workspaces
│   │   │   ├── AskAI.tsx   # Document-aware Chat Workspace
│   │   │   ├── Quiz.tsx    # MCQ Practice Arena
│   │   │   └── Flashcards.tsx # Topic-focused 3D Flashcard Deck
│   │   ├── library/        # Campus Library browser & note uploader
│   │   ├── moderator/      # Review queue & user role manager (prototype)
│   │   ├── analytics/      # Recharts overview charts & session tracking
│   │   ├── profile/        # User account details and activity history
│   │   └── NotFound.tsx    # 404 handler page
│   ├── App.tsx             # App routing mappings & React Query integration
│   ├── main.tsx            # Main React 18 DOM entrypoint
│   └── index.css           # Core styling system (Vanilla CSS variables + utility tokens)
├── supabase_schema.sql     # PostgreSQL database layout, triggers, and RLS policies
├── DOCUMENTATION.md        # Technical architectural design document and FAQs
├── vite.config.ts          # Vite build config with worker copying pipelines
├── tsconfig.json           # TypeScript configuration
└── README.md               # Visual repository documentation (this file)
```

---

## 🗄️ Database Architecture & Schemas

The application uses **Supabase (PostgreSQL)** for persistence. Below is a breakdown of the tables defined in `supabase_schema.sql`:

```mermaid
erDiagram
    profiles ||--o{ documents : "uploads"
    subjects ||--o{ documents : "categorizes"
    documents ||--o{ document_chunks : "contains"
    profiles ||--o{ study_sessions : "tracks"
    profiles ||--o{ library_notes : "shares"
    subjects ||--o{ library_notes : "categorizes"
    profiles ||--o{ activity_logs : "records"
    
    profiles {
        uuid id PK
        text email
        text full_name
        text role "student | moderator | admin"
        timestamp created_at
    }
    subjects {
        uuid id PK
        text name
        text code
        timestamp created_at
    }
    documents {
        uuid id PK
        text title
        uuid subject_id FK
        uuid user_id FK
        text status "processing | completed | failed"
        text file_path
        timestamp created_at
    }
    document_chunks {
        uuid id PK
        uuid document_id FK
        text chunk_text
        integer page_number
    }
    library_notes {
        uuid id PK
        text title
        text description
        text file_path
        uuid subject_id FK
        uuid user_id FK
        text status "pending | approved | rejected"
        integer upvotes_count
    }
```

### Table Explanations:
1.  **`profiles`**: Tracks user information and their permissions (`student`, `moderator`, or `admin`). Integrates directly with Supabase `auth.users` via database triggers.
2.  **`subjects`**: Standard engineering subjects (e.g., Operating Systems, Databases, Data Structures).
3.  **`documents`**: Track uploaded PDF metadata, URLs, and extraction state.
4.  **`document_chunks`**: Stores extracted text pages/segments, mapped back to the original PDF page number for citation lookup.
5.  **`study_sessions`**: Logs student study activity, tracking study times and subjects for the dashboard stats.
6.  **`library_notes`**: Designed for shared notes with moderator approval (not yet connected to the UI).
7.  **`activity_logs`**: Designed for audit records (not yet used by the app).

---

## ⚙️ Local Setup & Execution

### 1. Pre-requisites
*   Ensure [Node.js (v18+)](https://nodejs.org/) is installed.

### 2. Install Project Dependencies
In the root directory, run:
```bash
npm install
```

### 3. Environment Configuration
Create a `.env` file in the root directory:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_GEMINI_API_KEY=your-google-gemini-api-key
```

> [!TIP]
> **Mock Sandbox Mode:** If no environment credentials are provided (or left as placeholders), the portal automatically operates in **Mock Sandbox Mode**. Data is kept in local storage. Without a Gemini key, built-in sample answers are used.

### 4. Supabase Setup
1. Create a project at [Supabase](https://supabase.com/).
2. Open the **SQL Editor** tab in your dashboard.
3. Paste the contents of `supabase_schema.sql` and click **Run**. This configures the schema, establishes Row Level Security (RLS) tables, and registers user signup triggers.

### 5. Launch the Server
Start the local Vite development server:
```bash
npm run dev
```
Open your browser and navigate to `http://localhost:5173`.

### 6. Roles
Every new account is a **student**. To promote someone, run this in the Supabase SQL Editor:
```sql
UPDATE public.profiles SET role = 'moderator' WHERE email = 'person@example.com';
```

## ⚠️ Known Limitations
*   The Gemini API key is included in the frontend bundle; API calls should move to a server function.
*   No retrieval (RAG) or embeddings; large PDFs are sent whole.
*   Library and moderator screens are not connected to the database.
*   Some access policies are broad or missing and need tightening.
*   No automated tests.

---

## 🔑 Activating Google OAuth Login
To enable seamless Google sign-in:
1.  **Google Cloud Console Setup:**
    *   Navigate to the [Google Cloud Console](https://console.cloud.google.com/).
    *   Configure a **Web Application** OAuth client.
    *   Add this redirect URI to the Google credentials:
        `https://<your-supabase-project-id>.supabase.co/auth/v1/callback`
    *   Copy the **Client ID** and **Client Secret**.
2.  **Supabase Setup:**
    *   Navigate to the Supabase Console > **Authentication** > **Providers** > **Google**.
    *   Enable the provider and input your Client ID and Client Secret.
3.  **Use:** Reload the app, and you can now log in using the **Sign in with Google** button!

---

## 👤 Author & Developer
*   **Name:** Karupothula Varun Goud
*   **GitHub Profile:** [@varungoud18](https://github.com/varungoud18)
*   **Repository:** [Studyys Codebase](https://github.com/varungoud18/Studyys)

