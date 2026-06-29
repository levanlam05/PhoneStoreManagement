# Hệ thống quản lý cửa hàng điện thoại

## 1. Giới thiệu đề tài

Website quản lý cửa hàng điện thoại được xây dựng theo mô hình tách frontend và backend. Hệ thống hỗ trợ khách hàng mua điện thoại trực tuyến, đồng thời cung cấp khu quản trị để nhân viên cửa hàng quản lý sản phẩm, đơn hàng, khách hàng, nhân sự, tài khoản và báo cáo.

## 2. Công nghệ sử dụng

- Frontend: React, React Router, React Hot Toast, Chart.js
- Backend: Java 17, Spring Boot, Spring Security, Spring Data JPA
- Database: MySQL
- Bảo mật: JWT, phân quyền theo vai trò, AES
- Chatbot: Google Gemini thông qua LangChain4j
- Thanh toán: chuyển khoản ngân hàng, tạo mã VietQR

## 3. Chức năng chính

### Khách hàng

- Xem danh sách sản phẩm điện thoại
- Tìm kiếm, lọc và xem thông tin sản phẩm
- Xem sản phẩm đang flash sale
- Thêm sản phẩm vào giỏ hàng
- Đặt hàng và xem thông tin thanh toán chuyển khoản
- Theo dõi lịch sử đơn hàng
- Hủy đơn hàng khi đơn còn ở trạng thái chờ xử lý
- Cập nhật hồ sơ cá nhân và đổi mật khẩu
- Sử dụng chatbot để hỏi gợi ý mua điện thoại theo giá, hãng, tồn kho và khuyến mãi

### Quản trị

- Đăng nhập khu quản trị theo tài khoản được phân quyền
- Xem dashboard tổng quan
- Quản lý sản phẩm
- Thiết lập flash sale cho sản phẩm
- Quản lý đơn hàng
- Quản lý khách hàng
- Quản lý nhân viên
- Quản lý tài khoản người dùng và vai trò
- Xem thống kê tồn kho
- Xem báo cáo bán hàng và tài chính

## 4. Phân quyền tài khoản

Hệ thống có các vai trò chính:

| Vai trò   | Mô tả                  |
| --------- | ---------------------- |
| ADMIN     | Quản trị viên hệ thống |
| MANAGER   | Quản lý cửa hàng       |
| SALES     | Nhân viên bán hàng     |
| INVENTORY | Nhân viên kho          |
| CUSTOMER  | Khách hàng             |

Tài khoản mẫu:

| Username    | Password | Vai trò   |
| ----------- | -------- | --------- |
| `admin`     | `123456` | ADMIN     |
| `manager`   | `123456` | MANAGER   |
| `sales`     | `123456` | SALES     |
| `inventory` | `123456` | INVENTORY |
| `customer`  | `123456` | CUSTOMER  |
| `customer2` | `123456` | CUSTOMER  |

## 5. Cấu trúc thư mục

```text
my-app/
|-- public/
|-- src/                         # Frontend React
|   |-- components/              # Component dùng chung
|   |-- contexts/                # Auth, cart, dữ liệu dùng chung
|   |-- layouts/                 # Layout khách hàng và quản trị
|   |-- pages/                   # Các trang chính
|   |-- services/                # Gọi API backend
|   |-- utils/                   # Hàm tiện ích
|-- backend-java/                # Backend Spring Boot
|   |-- src/main/java/
|   |-- src/main/resources/
|   |-- pom.xml
|-- package.json
|-- README.md
```

## 6. Cấu hình cơ sở dữ liệu

Backend dùng MySQL với cấu hình mặc định trong:

`backend-java/src/main/resources/application.properties`

```properties
server.port=8081

spring.datasource.url=jdbc:mysql://localhost:3306/web2_management?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Bangkok
spring.datasource.username=root
spring.datasource.password=123456

spring.jpa.hibernate.ddl-auto=update
```

Nếu MySQL trên máy dùng mật khẩu khác, sửa lại:

```properties
spring.datasource.username=root
spring.datasource.password=mat_khau_mysql
```

Database mặc định: `web2_management`.

## 7. Cấu hình chatbot

Chatbot dùng Gemini API. Nếu chưa cấu hình API key, hệ thống vẫn trả lời bằng logic dự phòng dựa trên dữ liệu sản phẩm trong database.

Cấu hình trong backend:

```properties
app.gemini.api-key=${GEMINI_API_KEY:}
app.gemini.model-name=${GEMINI_MODEL_NAME:gemini-2.5-flash}
```

Set API key trước khi chạy backend:

```powershell
$env:GEMINI_API_KEY="your-gemini-api-key"
```

## 8. Cách chạy dự án

Yêu cầu cài sẵn:

- Node.js và npm
- JDK 17 trở lên
- Maven
- MySQL Server

### Chạy backend

```powershell
cd "D:\Phat Trien Ung Dung Web2\my-app\backend-java"
mvn spring-boot:run
```

Hoặc chạy bằng npm script:

```powershell
cd "D:\Phat Trien Ung Dung Web2\my-app"
npm run server:java
```

Backend chạy tại:

- `http://localhost:8081`

### Chạy frontend

```powershell
cd "D:\Phat Trien Ung Dung Web2\my-app"
npm install
npm start
```

Frontend chạy tại:

- `http://localhost:3000`

## 9. Các đường dẫn chính

### Khách hàng

- `/store`: trang cửa hàng
- `/cart`: giỏ hàng
- `/profile`: hồ sơ cá nhân
- `/my-orders`: đơn hàng của tôi

### Quản trị

- `/admin/dashboard`: tổng quan
- `/admin/statistics`: thống kê
- `/admin/employees`: nhân viên
- `/admin/users`: người dùng
- `/admin/customers`: khách hàng
- `/admin/products`: sản phẩm
- `/admin/orders`: đơn hàng
- `/admin/reports`: báo cáo

## 10. Kiểm tra nhanh

Sau khi chạy backend và frontend:

1. Mở `http://localhost:3000/store`
2. Đăng nhập bằng `admin / 123456` để kiểm tra khu quản trị
3. Đăng nhập bằng `customer / 123456` để kiểm tra luồng mua hàng
4. Thử thêm sản phẩm vào giỏ hàng và tạo đơn hàng
5. Thử tạo flash sale trong trang quản lý sản phẩm
6. Thử hỏi chatbot:

```text
Máy nào rẻ nhất?
Máy nào đang khuyến mãi?
Tầm 15 triệu nên mua máy nào?
```

## 11. Lỗi thường gặp

### Không kết nối được backend

- Kiểm tra backend đã chạy ở cổng `8081`
- Kiểm tra API `http://localhost:8081/api/store/products`
- Kiểm tra frontend đang trỏ tới `http://localhost:8081/api`

### Backend không kết nối được MySQL

- Kiểm tra MySQL Server đã bật
- Kiểm tra username/password trong `application.properties`
- Kiểm tra database `web2_management`

### Chatbot không gọi Gemini

- Kiểm tra biến môi trường `GEMINI_API_KEY`
- Khởi động lại backend sau khi set API key

## 12. Lệnh build

Build frontend:

```powershell
cd "D:\Phat Trien Ung Dung Web2\my-app"
npm run build
```

Compile backend:

```powershell
cd "D:\Phat Trien Ung Dung Web2\my-app\backend-java"
mvn -DskipTests compile
```
