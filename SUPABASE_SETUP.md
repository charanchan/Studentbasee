# Supabase Setup Guide (From Scratch)

This project is wired to use **Supabase Postgres** + **Supabase Auth** with **Row Level Security (RLS)**. Follow these steps to create your Supabase project and connect it to the website.

---

## Step 1: Create a New Supabase Project

1. Go to [https://supabase.com](https://supabase.com) and sign in (or create a free account).
2. Click **New project**.
3. Choose your **Organization**, enter a **Project name** (e.g. `student-management`), set a strong **Database Password** (save it somewhere safe), and pick a **Region** close to you.
4. Click **Create new project** and wait ~1–2 minutes for provisioning to finish.

---

## Step 2: Create the Database Table & Security Policies

1. In your Supabase project dashboard, open **SQL Editor** from the left sidebar.
2. Click **New query**.
3. Open [supabase/schema.sql](supabase/schema.sql) in this folder, copy the entire SQL script, paste it into the SQL Editor, and click **Run**.

This creates:
- The `public.students` table with field constraints (`student_id`, `student_name`, `email`, `phone_number`, `gender`, `department`, `skills`, `dob`, `admission_date`, `address`, timestamps).
- Indexes and an `updated_at` trigger.
- **Row Level Security (RLS)** so anonymous visitors cannot query `public.students` directly, and only **admin** users (`app_metadata.role = 'admin'`) can add, edit, or delete records.
- The `public.student_portal_login(p_email, p_student_id)` RPC function so students can log into `student.html` using their **Email** + **Student ID** as the password without creating separate Auth users.
- Two starter sample students (`STU-2026-001` and `STU-2026-002`).

> **Note on Data API settings:** Ensure the `public` schema is exposed in **Project Settings → Data API** (it is exposed by default on new projects).

---

## Step 3: Create the Admin Login Account

Students do **not** need separate Supabase Auth accounts — any student added in the Admin Portal can immediately log into `student.html` using their **Email** and **Student ID** as the password (for example, `aarav.sharma@university.edu` / `STU-2026-001`).

1. Open **Authentication → Users** in the left sidebar.
2. Click **Add user → Create new user**:
   - **Admin account** (full add/edit/delete access): e.g. `admin@university.edu` with a strong password, and check **Auto Confirm User**.
3. Promote the admin user by giving it `role = 'admin'` inside `raw_app_meta_data` (run this in **SQL Editor**):

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
where email = 'admin@university.edu';
```

*(Replace `admin@university.edu` with the exact admin email you created.)*

> Why `app_metadata`? In Supabase, `app_metadata` cannot be edited by end users, whereas `user_metadata` can—so RLS checks `app_metadata` safely.

---

## Step 4: Connect Your Project Keys

1. In your Supabase dashboard, go to **Project Settings → API Keys** (or **API**).
2. Copy:
   - **Project URL** (looks like `https://xxxxxxxxxxxx.supabase.co`)
   - **Publishable key** (`sb_publishable_...`) — *or legacy `anon` public key*. Never put your `service_role` / secret key in frontend files.
3. Open [supabase-config.js](supabase-config.js) and paste your values:

```js
window.SUPABASE_CONFIG = {
  url: "https://YOUR_PROJECT_REF.supabase.co",
  publishableKey: "sb_publishable_YOUR_KEY_HERE"
};
```

---

## Step 5: Run and Test the Website

Serve the folder over a local HTTP server (for example VS Code **Live Server**, or `python -m http.server 5500` in `c:\students`), then open `http://localhost:5500/index.html`:

1. Open **Student Details Portal** (`student.html`) and sign in with a student's email and Student ID (for example `aarav.sharma@university.edu` and `STU-2026-001`) — you will see the student directory and profile viewer.
2. Open **Admin Management Portal** (`admin.html`) and sign in with `admin@university.edu` — you can add, edit, and delete student records stored directly in Supabase Postgres. Any new student you add can immediately sign into `student.html` with their email and Student ID.
