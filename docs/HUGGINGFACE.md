# Hugging Face Spaces (Docker)

HF Spaces Docker mode poora container chalata hai — WhatsApp socket isliye chal sakta hai, lekin **free tier ki limits dhyan me rakho** (neeche dekho).

## Deploy steps

1. [huggingface.co/new-space](https://huggingface.co/new-space) → **Docker** SDK select karo → blank template
2. Space repo me ye repo ka code push karo (ya files upload karo)
3. Space ke `README.md` ke **top pe ye YAML frontmatter** honi chahiye:

   ```yaml
   ---
   title: Baileys Session Generator
   emoji: 📱
   colorFrom: green
   colorTo: blue
   sdk: docker
   app_port: 8000
   pinned: false
   ---
   ```

   `app_port: 8000` zaroori hai — server isi port pe sunta hai (`Dockerfile` `EXPOSE 8000`).

4. **Settings → Variables and secrets** me `DATABASE_URL` ko **Secret** ke roop me add karo (Supabase/Neon ka connection string)
5. Space build hoke deploy ho jayega — `https://<user>-<space>.hf.space/health` → `{"ok":true,...}`

## Free tier limits (zaroor padho)

| Limit                                           | Asar                                                                                                          |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Space **48h inactivity ke baad sleep** hota hai | Socket mar jayega; sessions DB me safe hain, phir se pair karna hoga                                          |
| **Persistent storage paid** hai                 | File-based adapters (`auth_info/`) restart pe **delete** ho jate hain — `DATABASE_URL` (Postgres) hi use karo |
| Free CPU basic (2 vCPU, 16GB RAM)               | Ek-do session ke liye kaafi hai                                                                               |
| Public URL pe koi auth nahi                     | Rate limiting ke liye HF ke aage proxy lagao ya Space private rakho                                           |

> 💡 Supabase/Neon free Postgres + HF free Space = zero-cost setup, bas 48h sleep manzoor hai. Hamesha-on chahiye to paid persistent storage + paid hardware, ya Railway/Koyeb/Fly.io dekho ([DEPLOY.md](DEPLOY.md)).
