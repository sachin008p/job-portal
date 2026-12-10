# Smart Job Portal (Spring Boot + React)

## Run backend (Java 17 + Maven)
    cd backend && mvn spring-boot:run      # http://localhost:8080  (Swagger: /swagger-ui.html)
Default DB is H2 (no setup). For MySQL, edit `backend/src/main/resources/application.properties`.

## Run frontend (Node 18+)
    cd frontend && npm install && npm run dev   # http://localhost:5173

## Features
JWT auth, 2 roles, job CRUD, search + pagination, PDF resume upload, applicant dashboard, status updates, validation + global error handler.

## Next steps (to make it stronger)
Unit tests (JUnit + Mockito), resume-vs-job match score using the Claude API, deploy (Render + Vercel).
