# Terminal 1 - Backend
npm run start:backend

Since http://localhost:8089/comments works with just the backend:
The backend is serving the frontend files directly
This works, but you won’t get hot-reloading
For active development, also run npm run start:frontend and use http://localhost:3000/comments

# Terminal 2 - Frontend  
npm run start:frontend
# Both:
npm run start:dev

Rebuild the frontend: cd frontend && npm run build

Debug Backend
Debug Frontend

http://localhost:8089/comments?title=test_room
Debug:
http://localhost:4000/comments?title=test_room

*text* → Bold text
#text# → Aquamarine background
^text^ → Darksalmon background
|text| → Yellow background