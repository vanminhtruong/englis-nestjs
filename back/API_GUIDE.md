# API Guide - Backend NestJS với SQLite

## Cấu trúc thư mục (Chuẩn NestJS)

```
back/
├── src/
│   ├── config/              # Cấu hình (database, env, etc.)
│   │   └── database.config.ts
│   ├── entities/            # TypeORM entities
│   ├── dto/                 # Data Transfer Objects
│   ├── modules/             # Feature modules (controllers, services, DTOs)
│   ├── common/              # Shared resources
│   │   ├── dto/            # Common DTOs
│   │   ├── interfaces/     # TypeScript interfaces
│   │   ├── guards/         # Authentication guards
│   │   ├── interceptors/   # Request/Response interceptors
│   │   ├── decorators/     # Custom decorators
│   │   └── filters/        # Exception filters
│   ├── app.module.ts
│   ├── app.controller.ts
│   ├── app.service.ts
│   └── main.ts
├── database/               # SQLite database files
└── test/                   # Test files
```

## Cài đặt

```bash
# Cài đặt dependencies
npm install

# Các package chính đã được cài:
# - @nestjs/typeorm: TypeORM integration cho NestJS
# - typeorm: ORM cho TypeScript/JavaScript
# - better-sqlite3: SQLite driver
```

## Chạy ứng dụng

```bash
# Development mode với watch
npm run start:dev

# Production mode
npm run start:prod

# Debug mode
npm run start:debug
```

## Kiểm tra backend

```bash
curl http://localhost:3000/
```

GET / trả về HTTP 200 và giữ nguyên nội dung phản hồi để kiểm tra kết nối.

## Database

- **Type:** SQLite (better-sqlite3)
- **Location:** `database/database.sqlite`
- **Auto-sync:** Enabled (chỉ dùng trong development)
- **Logging:** Enabled

## Thêm module mới

```bash
# Tạo module (trong folder modules)
nest g module modules/your-module

# Tạo controller (trong folder controllers)
nest g controller controllers/your-module --flat

# Tạo service (trong folder services)
nest g service services/your-module --flat

# Tạo entity (trong folder entities)
nest g class entities/your-entity.entity --no-spec

# Tạo DTO (trong folder dto)
nest g class dto/your-dto.dto --no-spec
```

**Lưu ý:** Sau khi tạo, cần cập nhật import paths trong module file để trỏ đúng đến controllers và services.

## Testing

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov
```

## Linting & Formatting

```bash
# Lint code
npm run lint

# Format code
npm run format
```

## Ghi chú

- Database sẽ tự động tạo khi chạy lần đầu
- Synchronize mode đang bật (tự động sync schema) - chỉ dùng trong development
- Trong production nên sử dụng migrations thay vì synchronize
