# Database Design – MongoDB & Mongoose

## Collections Overview

### 1. `users`
- `name`: String (required, 2–100 chars)
- `email`: String (required, unique, lowercase)
- `passwordHash`: String (required, `select: false`)
- `phone`: String
- `role`: Enum (`citizen`, `official`, `admin`, indexed)
- `department`: ObjectId ref `Department` (indexed)
- `wardArea`: String
- `isActive`: Boolean (default `true`, indexed)
- `createdAt`, `updatedAt`: Date

### 2. `departments`
- `departmentName`: String (required, unique)
- `code`: String (required, unique, uppercase)
- `description`: String
- `categories`: [String]
- `officials`: [ObjectId ref `User`]
- `isActive`: Boolean

### 3. `categories`
- `name`: String (required, unique)
- `description`: String
- `defaultDepartment`: ObjectId ref `Department`
- `slaHours`: Number (default 72)
- `isActive`: Boolean

### 4. `complaints`
- `complaintId`: String (unique, format `NMF-YYYY-XXXX`, indexed)
- `citizenId`: ObjectId ref `User` (required, indexed)
- `title`, `description`, `category`, `location`, `area` (indexed)
- `priority`: Enum (`Low`, `Medium`, `High`, `Critical`, indexed)
- `images`: [String]
- `assignedDepartment`: ObjectId ref `Department` (indexed)
- `assignedOfficial`: ObjectId ref `User` (indexed)
- `status`: Enum (`Submitted`, `Acknowledged`, `Assigned`, `In Progress`, `Resolved`, `Rejected`, indexed)
- `remarks`: Embedded array `{ text, status, updatedBy, updatedByName, updatedByRole, createdAt }`
- `rejectionReason`: String
- `resolutionEvidence`: [String]
- `resolvedAt`: Date
- `dueAt`: Date (indexed for overdue SLA queries)

### 5. `notifications`
- `userId`: ObjectId ref `User` (indexed)
- `title`, `message`, `complaintCode`
- `complaintId`: ObjectId ref `Complaint`
- `isRead`: Boolean (indexed)
- `createdAt`: Date

### 6. `activitylogs`
- `userId`: ObjectId ref `User` (indexed)
- `action`: String
- `details`: String
- `complaintId`: ObjectId ref `Complaint`
- `complaintCode`: String
- `timestamp`: Date (indexed)
