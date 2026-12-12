<div align="center">

# 🏛️ MusePath

### Interactive Museum Guide & Digital Heritage Platform

Discover. Explore. Experience.

A full-stack interactive museum platform that transforms traditional
museum visits into engaging digital experiences through QR codes,
audio guides, personalized tours and interactive exhibits.

[![Live Demo](https://img.shields.io/badge/Live_Demo-Visit_MusePath-7C3AED?style=for-the-badge)](https://musepath-three.vercel.app/)
[![Backend API](https://img.shields.io/badge/Backend-Render-46E3B7?style=for-the-badge)](https://musepath-api.onrender.com/)
[![GitHub](https://img.shields.io/badge/GitHub-Source_Code-181717?style=for-the-badge&logo=github)](https://github.com/Hitarth7705/MusePath)

![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express.js-000000?style=flat-square&logo=express)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-0055FF?style=flat-square&logo=framer)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel)
![Render](https://img.shields.io/badge/Render-46E3B7?style=flat-square&logo=render)

</div>

---

## 📖 About the Project

MusePath is a MERN stack-based interactive museum guide designed
to improve the way visitors discover, understand and experience
museum collections.

Traditional museums often depend on printed information boards,
physical maps and manual tour guides. MusePath provides a digital
alternative that allows visitors to explore exhibits, scan QR codes,
listen to audio descriptions and create personalized museum tours.

The platform also includes a dedicated administrator panel for
managing museum content, visitor accounts, tours, feedback,
QR codes and audio guides.

MusePath combines modern web technologies, responsive design,
interactive animations and cloud infrastructure to deliver
an engaging museum experience.

---

## 🎯 Project Objectives

- Digitize traditional museum experiences.
- Provide easy access to historical and cultural information.
- Enable QR-based exhibit discovery.
- Provide interactive audio narration.
- Allow visitors to create personalized museum tours.
- Improve visitor engagement through interactive features.
- Simplify museum administration and content management.
- Provide a responsive and accessible web experience.

---

## 🌐 Live Deployment

| Resource | URL |
|----------|-----|
| Live Website | https://musepath-three.vercel.app/ |
| Backend API | https://musepath-api.onrender.com/ |
| API Health Check | https://musepath-api.onrender.com/api/health |
| Exhibits API | https://musepath-api.onrender.com/api/exhibits |
| GitHub Repository | https://github.com/Hitarth7705/MusePath |

> The backend may experience a short cold-start delay when hosted
> on a free Render instance.

---

## ✨ Key Features

### Visitor Module

| Feature | Description |
|---------|-------------|
| Interactive Homepage | Animated introduction to museum collections |
| User Authentication | Secure registration and login |
| Explore Exhibits | Browse museum artifacts and collections |
| Smart Search | Search exhibits by keywords and exhibit codes |
| Category Filters | Discover exhibits by category |
| Exhibit Details | Historical information, stories and highlights |
| QR Code Scanner | Discover exhibits using a mobile camera |
| Manual Code Entry | Access exhibits using unique exhibit codes |
| Audio Guide | Listen to exhibit narration |
| Playback Controls | Control narration speed and volume |
| Favorites | Save preferred museum exhibits |
| Tour Builder | Create personalized museum itineraries |
| Tour Management | View and delete saved tours |
| Visitor Feedback | Submit ratings and reviews |
| Responsive Design | Desktop, tablet and mobile support |

### Administrator Module

| Feature | Description |
|---------|-------------|
| Admin Dashboard | Overview of museum statistics |
| Exhibit Management | Create, update and delete exhibits |
| Tour Management | Manage visitor museum tours |
| Visitor Management | View registered visitors and engagement |
| Feedback Management | Review visitor ratings and comments |
| QR Code Management | Generate and download exhibit QR codes |
| Audio Management | Manage narration scripts and audio URLs |
| Analytics | Visualize museum activity and statistics |
| Profile Management | Update administrator information |
| Password Management | Change administrator password |
| Role-Based Access | Restrict administrative functionality |

---

## 🎨 User Interface & Animations

MusePath includes a modern museum-inspired interface with
a consistent purple and white visual theme.

### Design Features

- Animated landing page
- Smooth page transitions
- Interactive exhibit cards
- Animated backgrounds
- Scroll-based animations
- Hover effects
- Loading skeletons
- Animated statistics
- Interactive charts
- Responsive navigation
- Animated modal dialogs
- Toast notifications
- Reduced-motion support

### Animation Technologies

- Framer Motion
- GSAP
- CSS animations
- CSS transitions

---

## 🛠️ Technology Stack

### Frontend

| Technology | Purpose |
|------------|---------|
| React.js | Component-based user interface |
| Vite | Development server and production builds |
| React Router | Client-side navigation |
| Axios | REST API communication |
| Framer Motion | UI animations and transitions |
| GSAP | Animation capabilities |
| Lucide React | Interface icons |
| Recharts | Dashboard charts and analytics |
| React Hot Toast | User notifications |
| ZXing Browser | Camera-based QR code scanning |
| QRCode React | QR code rendering |
| Web Speech API | Text-to-speech narration |
| CSS3 | Responsive styling and animations |

### Backend

| Technology | Purpose |
|------------|---------|
| Node.js | JavaScript runtime |
| Express.js | REST API development |
| Mongoose | MongoDB object modelling |
| JSON Web Token | Token-based authentication |
| bcrypt.js | Password hashing |
| QRCode | Server-side QR code generation |
| CORS | Cross-origin request configuration |
| dotenv | Environment variable management |
| Morgan | HTTP request logging |
| Nodemon | Development server monitoring |

### Database & Deployment

| Technology | Purpose |
|------------|---------|
| MongoDB Atlas | Cloud database |
| Git | Version control |
| GitHub | Source code management |
| Vercel | Frontend deployment |
| Render | Backend deployment |

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    U[Visitor] --> F
    A[Administrator] --> F

    F[React and Vite Frontend - Vercel]
    F -->|HTTPS REST API| B[Node.js and Express - Render]

    B --> AUTH[Authentication Middleware]
    AUTH --> API[Application Controllers]

    API --> M[Mongoose ODM]
    M --> DB[(MongoDB Atlas)]

    API --> QR[QR Code Generator]
    QR --> F

    F --> AUDIO[Web Speech API]
    F --> SCAN[ZXing QR Scanner]
```

---

## 🔄 Application Workflow

```mermaid
flowchart TD
    A[Open MusePath] --> B[Login or Register]
    B --> C{User Role}

    C -->|Visitor| D[Visitor Dashboard]
    C -->|Administrator| E[Admin Dashboard]

    D --> F[Explore Exhibits]
    D --> G[Scan QR Code]
    D --> H[My Tours]
    D --> I[Favorites]

    F --> J[Exhibit Details]
    G --> J

    J --> K[Audio Guide]
    J --> L[Visitor Feedback]
    J --> M[Add to Favorites]
    J --> N[Add to Tour]

    E --> O[Manage Exhibits]
    E --> P[Manage Tours]
    E --> Q[Manage Visitors]
    E --> R[Manage Feedback]
    E --> S[Manage QR Codes]
    E --> T[Manage Audio]
    E --> V[Manage Profile]
```

---

## 📸 Application Screenshots

### Visitor Interface

#### Homepage

![Homepage](docs/screenshots/home.png)

#### Login Page

![Login](docs/screenshots/login.png)

#### Explore Museum Exhibits

![Explore](docs/screenshots/explore.png)

#### Exhibit Details

![Exhibit Details](docs/screenshots/exhibit.png)

#### QR Code Scanner

![QR Scanner](docs/screenshots/scanner.png)

#### Personalized Tour Builder

![Tours](docs/screenshots/tours.png)

#### Favorites

![Favorites](docs/screenshots/favorites.png)

### Administrator Interface

#### Admin Dashboard

![Admin Dashboard](docs/screenshots/admin-dashboard.png)

#### Exhibit Management

![Manage Exhibits](docs/screenshots/admin-exhibits.png)

#### Tour Management

![Manage Tours](docs/screenshots/admin-tours.png)

#### Visitor Management

![Manage Visitors](docs/screenshots/admin-visitors.png)

#### Feedback Management

![Manage Feedback](docs/screenshots/admin-feedback.png)

#### QR Code Management

![Manage QR Codes](docs/screenshots/admin-qr.png)

#### Audio Guide Management

![Manage Audio](docs/screenshots/admin-audio.png)

#### Administrator Profile

![Admin Profile](docs/screenshots/admin-profile.png)

---

## 📁 Project Structure

```text
MusePath/
│
├── backend/
│   ├── controllers/
│   ├── data/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── tests/
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
├── frontend/
│   ├── public/
│   │   └── images/
│   │
│   ├── src/
│   │   ├── admin/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── styles.css
│   │   ├── design-system.css
│   │   ├── modern-theme.css
│   │   ├── muse-motion.css
│   │   └── main.jsx
│   │
│   ├── .env.example
│   ├── package.json
│   ├── vite.config.js
│   └── vercel.json
│
├── docs/
│   └── screenshots/
│
├── .gitignore
├── package.json
└── README.md
```

---

## ⚙️ Installation & Local Setup

### Prerequisites

- Node.js and npm
- Git
- MongoDB Community Server or MongoDB Atlas
- Visual Studio Code or another code editor

The project has been developed and deployed using Node.js 24.

### 1. Clone the repository

```bash
git clone https://github.com/Hitarth7705/MusePath.git
cd MusePath
```

### 2. Install dependencies

Install the root dependencies:

```bash
npm install
```

Install frontend and backend dependencies:

```bash
npm run install:all
```

### 3. Configure backend environment variables

Create a `.env` file inside the backend directory.

```env
PORT=5001
HOST=127.0.0.1
NODE_ENV=development

MONGO_URI=mongodb://127.0.0.1:27017/musepath

JWT_SECRET=replace-with-a-long-random-secret

CLIENT_URL=http://localhost:5173,http://localhost:5174,http://127.0.0.1:5173

PUBLIC_FRONTEND_URL=http://localhost:5173
```

For MongoDB Atlas, replace `MONGO_URI` with your own
Atlas connection string.

Generate a secure JWT secret using:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 4. Configure frontend environment variables

Create a `.env` file inside the frontend directory.

```env
VITE_API_URL=http://127.0.0.1:5001/api
```

### 5. Seed museum exhibit data

Run the following command from the project root:

```bash
npm run seed:exhibits --prefix backend
```

This populates the configured database with demonstration
museum exhibits.

Use a development database when seeding sample data.

### 6. Start the application

```bash
npm run dev
```

The frontend and backend will start concurrently.

| Service | Local URL |
|---------|-----------|
| Frontend | http://localhost:5173 |
| Backend | http://127.0.0.1:5001 |
| Health API | http://127.0.0.1:5001/api/health |

If port 5173 is occupied, Vite may select another port.
Ensure that the selected frontend origin is included in CLIENT_URL.

---

## 🗄️ Database Design

MusePath uses MongoDB as its primary database.

### Users Collection

Stores registered visitor and administrator information.

- Name
- Email address
- Hashed password
- User role
- Favorite exhibits
- Saved tours
- Creation and update timestamps

### Exhibits Collection

Stores museum artifact information.

- Exhibit code
- Title
- Subtitle
- Category
- Historical era
- Museum location
- Estimated viewing duration
- Image
- Description
- Historical story
- Audio narration
- Highlights
- Featured status
- Creation and update timestamps

### Feedback Collection

Stores visitor feedback for museum exhibits.

- Exhibit reference
- User reference
- Visitor name
- Rating
- Comment
- Creation and update timestamps

### Database Relationships

```mermaid
erDiagram
    USER ||--o{ TOUR : creates
    USER ||--o{ FEEDBACK : submits
    EXHIBIT ||--o{ FEEDBACK : receives
    USER }o--o{ EXHIBIT : favorites
    TOUR }o--o{ EXHIBIT : contains

    USER {
        ObjectId id PK
        string name
        string email
        string password
        string role
    }

    EXHIBIT {
        ObjectId id PK
        string code
        string title
        string category
        string era
        number duration
        string description
        string audioText
        boolean featured
    }

    TOUR {
        ObjectId id
        string name
        date createdAt
    }

    FEEDBACK {
        ObjectId id PK
        ObjectId exhibit FK
        ObjectId user FK
        number rating
        string comment
    }
```

> Tours are embedded within user documents rather than stored
> in a separate MongoDB collection. The diagram represents
> their logical relationships.

---

## 🔌 REST API Documentation

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register a visitor |
| POST | /api/auth/login | Authenticate a user |
| GET | /api/auth/me | Get authenticated user |

### Public Exhibit APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/exhibits | Get museum exhibits |
| GET | /api/exhibits/:id | Get exhibit by ID |
| GET | /api/exhibits/code/:code | Get exhibit by code |

### Visitor APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/visitor/favorites | Get saved favorites |
| POST | /api/visitor/favorites/:id | Toggle favorite |
| GET | /api/visitor/tours | Get saved tours |
| POST | /api/visitor/tours | Create a tour |
| DELETE | /api/visitor/tours/:id | Delete a tour |
| GET | /api/visitor/feedback/:id | Get exhibit feedback |
| POST | /api/visitor/feedback/:id | Submit feedback |

### Administrator APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/admin/dashboard | Dashboard statistics |
| GET | /api/admin/exhibits | List exhibits |
| POST | /api/admin/exhibits | Create exhibit |
| PUT | /api/admin/exhibits/:id | Update exhibit |
| DELETE | /api/admin/exhibits/:id | Delete exhibit |
| GET | /api/admin/exhibits/:id/qr | Generate QR code |
| GET | /api/admin/tours | List visitor tours |
| POST | /api/admin/tours | Create tour |
| PUT | /api/admin/tours/:id | Update tour |
| DELETE | /api/admin/tours/:id | Delete tour |
| GET | /api/admin/visitors | List visitors |
| GET | /api/admin/feedback | List feedback |
| DELETE | /api/admin/feedback/:id | Delete feedback |
| GET | /api/admin/profile | Get admin profile |
| PUT | /api/admin/profile | Update admin profile |
| PUT | /api/admin/password | Change password |

### System API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | / | API welcome message |
| GET | /api/health | Backend and database health |

Protected endpoints require a valid authentication token.

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

Administrator endpoints additionally require the administrator role.

---

## 📱 QR Code Mechanism

MusePath provides QR-based museum exhibit discovery.

1. An administrator selects a museum exhibit.
2. The backend generates a QR code containing its exhibit URL.
3. The QR code can be downloaded and displayed near the artifact.
4. Visitors scan the QR code using a mobile camera.
5. The application identifies the corresponding exhibit.
6. The exhibit details page displays relevant information.

```mermaid
flowchart LR
    A[Admin] --> B[Select Exhibit]
    B --> C[Generate QR Code]
    C --> D[Display QR Code]
    D --> E[Visitor Scans]
    E --> F[Identify Exhibit]
    F --> G[Exhibit Details]
```

Camera access requires browser permission and a secure context,
such as HTTPS or localhost.

---

## 🔊 Audio Guide Mechanism

MusePath uses the browser's Web Speech API to convert museum
exhibit narration scripts into spoken audio.

Audio guide functionality includes:

- Text-to-speech narration
- Play and pause controls
- Resume and stop controls
- Playback speed adjustment
- Volume adjustment
- Narration transcript
- Administrator-managed narration scripts

Recorded audio URLs can also be configured for exhibits
that support external audio playback.

Browser voice availability and speech quality may vary
depending on the operating system and browser.

---

## 🔐 Authentication & Security

MusePath implements authentication and authorization using:

- JWT-based authentication
- bcrypt password hashing
- Role-based administrator authorization
- Protected frontend routes
- Backend authentication middleware
- Environment variable management
- Configured CORS origins
- MongoDB schema validation
- Database uniqueness constraints and indexes

Sensitive credentials such as MongoDB connection strings
and JWT secrets must remain on the backend.

The frontend API URL is public configuration.

Dependency auditing and additional production security
hardening are ongoing maintenance activities.

---

## ⚡ Performance Optimization

MusePath incorporates several performance-oriented techniques:

- React lazy loading
- Route-based code splitting
- Lazy-loaded exhibit images
- Optimized production builds using Vite
- Memoized components
- Request cancellation
- Responsive animation effects
- Reduced-motion support
- Database indexing
- Loading placeholders

These techniques are intended to reduce unnecessary loading
and improve the overall user experience.

---

## 🧪 System Testing

The project includes automated API integration tests for:

- User registration and login
- Authentication validation
- Administrator authorization
- Exhibit creation and management
- Duplicate exhibit code validation
- Favorites functionality
- Tour management
- Feedback submission
- QR code generation
- Administrator profile retrieval
- Invalid API requests

### Recorded Test Results

| Metric | Result |
|--------|--------|
| Total test cases | 45 |
| Passed | 44 |
| Failed | 1 |
| Skipped | 0 |
| Initial pass rate | 97.78% |

The initial failed test involved duplicate exhibit code validation.
Database index initialization and validation changes were subsequently
introduced.

A complete regression test is required to confirm the final result.

### Running Integration Tests

Use a separate MongoDB database named `musepath_test`
and a separate backend instance on port 5002.

Configure the test environment and administrator using
the scripts in the backend/tests directory.

```bash
npm run test:setup --prefix backend
npm test --prefix backend
```

Never run destructive integration tests against the
production museum database.

---

## ☁️ Cloud Deployment

### Frontend — Vercel

| Configuration | Value |
|---------------|-------|
| Root Directory | frontend |
| Framework | Vite |
| Build Command | npm run build |
| Output Directory | dist |
| Install Command | npm ci |

Frontend environment variable:

```env
VITE_API_URL=https://musepath-api.onrender.com/api
```

### Backend — Render

| Configuration | Value |
|---------------|-------|
| Root Directory | backend |
| Runtime | Node.js |
| Build Command | npm ci |
| Start Command | npm start |
| Health Check Path | /api/health |

Backend environment variables:

```env
MONGO_URI=your-mongodb-atlas-connection-string
JWT_SECRET=your-secure-jwt-secret
NODE_ENV=production
HOST=0.0.0.0
CLIENT_URL=https://musepath-three.vercel.app
PUBLIC_FRONTEND_URL=https://musepath-three.vercel.app
```

Render automatically assigns the production server port.

### Database — MongoDB Atlas

MongoDB Atlas provides cloud-hosted storage for:

- Registered users
- Museum exhibits
- Favorite exhibits
- Personalized tours
- Visitor feedback

The database network access configuration must permit
connections from the backend hosting service.

---

## 📊 Deployment Architecture

```mermaid
flowchart TD
    G[GitHub Repository]

    G -->|Frontend Deployment| V[Vercel]
    G -->|Backend Deployment| R[Render]

    U[Visitor or Administrator] -->|HTTPS| V
    V -->|REST API Requests| R
    R -->|Mongoose| M[(MongoDB Atlas)]
```

---

## ⚠️ Current Limitations

- Internet connectivity is required for the hosted application.
- QR scanning depends on camera availability and permissions.
- Text-to-speech voices vary across browsers.
- Free hosting instances may experience cold-start delays.
- Exhibit information requires administrator maintenance.
- Full production regression testing remains necessary.

---

## 🚀 Future Enhancements

- AI-powered museum assistant
- Multilingual audio guides
- Augmented reality exhibit experiences
- Indoor museum navigation
- Interactive museum floor maps
- Virtual museum tours
- Personalized exhibit recommendations
- Progressive Web App support
- Offline exhibit information
- Digital museum ticket booking
- Visitor achievement badges
- Advanced visitor analytics
- Multi-museum management
- Interactive educational quizzes
- 3D artifact visualization

---

## 🎓 Learning Outcomes

The development of MusePath demonstrates practical experience in:

- Full-stack MERN development
- REST API design and implementation
- MongoDB database modelling
- Authentication and authorization
- React component architecture
- Responsive UI development
- Animation libraries
- QR code generation and scanning
- Browser-based audio narration
- Dashboard analytics
- Automated API testing
- Performance optimization
- Git and GitHub workflows
- Cloud deployment

---

## 👨‍💻 Developer

### Hitarth Purani

MCA Student | Full-Stack Developer

[![GitHub](https://img.shields.io/badge/GitHub-Hitarth7705-181717?style=for-the-badge&logo=github)](https://github.com/Hitarth7705)

---

## 🙏 Acknowledgements

- React.js Community
- Node.js Community
- MongoDB
- Framer Motion
- Lucide Icons
- ZXing
- Recharts
- Vercel
- Render

---

<div align="center">

### 🏛️ MusePath

Bringing History Closer Through Technology.

**Discover the Past. Experience the Present.**

If you find this project useful, consider giving it a ⭐.

[Visit MusePath](https://musepath-three.vercel.app/)

Developed by **Hitarth Purani**

</div>