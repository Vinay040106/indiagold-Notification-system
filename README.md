# Indigold Notification System

A backend notification service that accepts a generic notification payload, routes it to enabled user channels, and stores the delivery outcome for audit purposes.

## Project Overview

This project is designed as a backend engineering assignment for a notification system. It provides a unified API endpoint for sending notifications to multiple user channels while respecting each user's opt-in preferences. The service supports Email, SMS, Push, and In-App notifications using mock provider implementations and logs every result in a database for auditing.

## Features

- Single REST endpoint for sending notifications
- Required field validation before processing
- Support for four channels:
  - Email
  - SMS
  - Push
  - In-App
- User preference enforcement using channel opt-in settings
- Delivery status tracking for sent, skipped, and failed notifications
- Notification history storage for auditing and debugging
- Unit tests for routing and preference logic

## Tech Stack

- Node.js
- Express.js
- SQLite
- Node Test Runner

## Project Structure

```text
src/
  db.js
  server.js
  services/
    channelProviders.js
    notificationService.js

test/
  notificationService.test.js
```

## Setup Instructions

1. Install dependencies:

```bash
npm install
```

2. Start the application:

```bash
npm start
```

3. Access the server at:

```text
http://localhost:3000
```

## API Endpoints

### 1) Send Notification

POST `/api/notifications`

Request body:

```json
{
  "userId": 1,
  "title": "Welcome",
  "body": "Your account has been created.",
  "channels": ["email", "sms", "push"]
}
```

Example response:

```json
{
  "message": "Notification processing completed",
  "data": {
    "userId": 1,
    "totalRequested": 3,
    "sent": 2,
    "skipped": 1,
    "failed": 0,
    "results": [
      { "channel": "email", "status": "sent" },
      { "channel": "sms", "status": "skipped", "reason": "User preference disabled" },
      { "channel": "push", "status": "sent" }
    ]
  }
}
```

### 2) Get User Preferences

GET `/api/users/:id/preferences`

### 3) Get Notification History

GET `/api/users/:id/history`

## Testing

Run the unit tests with:

```bash
npm test
```

Verified test output:

- 4 tests passed
- 0 tests failed

## Example curl Commands

### Health Check

```bash
curl http://localhost:3000/health
```

### Send Notification

```bash
curl -X POST http://localhost:3000/api/notifications \
  -H "Content-Type: application/json" \
  --data-raw '{"userId":1,"title":"Welcome","body":"Your account has been created.","channels":["email","sms","push"]}'
```

### Get User Preferences

```bash
curl http://localhost:3000/api/users/1/preferences
```

### Get Notification History

```bash
curl http://localhost:3000/api/users/1/history
```

## Architecture

This system follows a modular backend design:

- API layer handles inbound HTTP requests
- Notification service validates and routes payloads
- Channel providers simulate provider-specific delivery logic
- Database stores user preferences and notification history

## Class Diagram

```mermaid
classDiagram
    class NotificationController {
        +sendNotification()
    }

    class NotificationService {
        +processNotification(payload, db)
        +normalizeChannels(channels)
    }

    class ChannelProvider {
        +send(payload)
    }

    class EmailProvider
    class SMSProvider
    class PushProvider
    class InAppProvider

    class UserRepository {
        +getUserById()
        +getUserPreferences()
        +insertNotification()
    }

    NotificationController --> NotificationService
    NotificationService --> ChannelProvider
    EmailProvider --|> ChannelProvider
    SMSProvider --|> ChannelProvider
    PushProvider --|> ChannelProvider
    InAppProvider --|> ChannelProvider
    NotificationService --> UserRepository
```

## ER Diagram

```mermaid
erDiagram
    USERS ||--o{ USER_PREFERENCES : has
    USERS ||--o{ NOTIFICATIONS : logs

    USERS {
        int id PK
        string name
        string email
        string phone
    }

    USER_PREFERENCES {
        int id PK
        int user_id FK
        bool email_enabled
        bool sms_enabled
        bool push_enabled
        bool in_app_enabled
    }

    NOTIFICATIONS {
        int id PK
        int user_id FK
        string channel
        string title
        string body
        string status
        datetime created_at
    }
```

## Notes

This is a simplified but functional version of the assignment, designed for an internship project. The notification providers are mock implementations to demonstrate routing behavior and integration patterns without requiring external service credentials.
