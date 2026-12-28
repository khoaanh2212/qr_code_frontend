import type { LegalContent } from ".";

export const legal: LegalContent = {
  privacy: {
    title: "Chính sách quyền riêng tư",
    description: "ProofQR thu thập gì về chủ tài khoản và người quét mã, để làm gì, giữ trong bao lâu và cách bạn thực hiện quyền của mình.",
    intro:
      "ProofQR tạo mã QR. Chính sách này giải thích chúng tôi thu thập gì, vì sao, giữ trong bao lâu, ai xử lý dữ liệu cho chúng tôi và cách bạn thực hiện quyền của mình. Chính sách áp dụng cho hai nhóm người: chủ tài khoản, và người quét một mã do ai đó tạo bằng ProofQR.",
    sections: [
      {
        id: "accounts",
        heading: "Nếu bạn có tài khoản",
        paragraphs: [
          "Chúng tôi lưu địa chỉ email, tên hiển thị, mật khẩu (chỉ ở dạng băm một chiều), email và mã định danh tài khoản Google nếu bạn đăng nhập bằng Google, thiết lập xác minh hai bước và các phiên đăng nhập của bạn.",
          "Chúng tôi lưu những gì bạn tạo: mã QR, nơi mã dẫn tới và các đích đến trước đó, trang lưu trữ và tệp bạn tải lên, thiết kế, thư mục, thông tin chiến dịch, và nhật ký các thao tác liên quan đến bảo mật trên tài khoản.",
          "Chúng tôi dùng các dữ liệu này để vận hành dịch vụ, giữ tài khoản an toàn và trả lời bạn. Chúng tôi không bán dữ liệu và không dùng cho quảng cáo.",
        ],
      },
      {
        id: "scans",
        heading: "Nếu bạn quét một mã",
        paragraphs: [
          "Khi một mã động được quét, chúng tôi ghi lại thời điểm (đến phút), quốc gia và thành phố mà nhà cung cấp mạng của chúng tôi suy ra từ kết nối, cùng loại thiết bị, hệ điều hành và trình duyệt, đọc từ chuỗi user agent đã được rút gọn.",
          "Chúng tôi không bao giờ lưu địa chỉ IP, vị trí chính xác hay trang bạn đến từ đó. Để đếm lượt quét duy nhất, chúng tôi giữ một giá trị băm có khóa của địa chỉ mạng; khóa đổi mỗi ngày và bị xóa sau hai ngày, nên sau đó giá trị băm không thể truy ngược về bạn.",
          "Nếu bạn gửi biểu mẫu trên một trang lưu trữ (góp ý hoặc đánh giá), chúng tôi giữ nội dung bạn viết, cùng tên và email nếu bạn chọn để lại, cho chủ mã, và giá trị băm có khóa của địa chỉ mạng trong 30 ngày để hạn chế lạm dụng.",
        ],
      },
      {
        id: "visits",
        heading: "Nếu bạn truy cập trang web của chúng tôi",
        paragraphs: [
          "Các trang công khai (trang chủ, bảng giá, các chính sách và những trang tương tự) đếm lượt truy cập dưới dạng tổng ẩn danh theo ngày cho từng trang. Chỉ địa chỉ trang được gửi đi, không kèm tham số truy vấn; không đặt cookie, không lưu địa chỉ IP hay mã định danh thiết bị, và bỏ qua bot. Nếu trình duyệt của bạn gửi Do Not Track hoặc Global Privacy Control, chúng tôi không đếm gì cả.",
        ],
      },
      {
        id: "retention",
        heading: "Chúng tôi giữ dữ liệu bao lâu",
        paragraphs: [
          "Từng lượt quét bị xóa sau 13 tháng; tổng theo ngày và số liệu theo thành phố được giữ chừng nào mã còn tồn tại.",
          "Nội dung biểu mẫu bị xóa sau 24 tháng. Báo cáo vi phạm giữ giá trị băm mạng của người báo cáo đến 30 ngày sau khi báo cáo được xử lý.",
          "Khi bạn xóa tài khoản, các phiên đăng nhập kết thúc ngay, mã của bạn ngừng hoạt động và dữ liệu cá nhân bị xóa sau 30 ngày.",
        ],
      },
      {
        id: "processors",
        heading: "Ai xử lý dữ liệu cho chúng tôi",
        paragraphs: [
          "Cloudflare truyền tải lưu lượng, lưu tệp tải lên, kiểm tra biểu mẫu chống bot (Turnstile) và bảo vệ công cụ quản trị của chúng tôi. Một nhà cung cấp email gửi email của chúng tôi. Google cung cấp đăng nhập bằng Google và kiểm tra đích đến với Safe Browsing. Khi có gói trả phí, Stripe sẽ xử lý thanh toán; chúng tôi không bao giờ thấy đầy đủ số thẻ.",
          "Máy chủ của chúng tôi và các nhà cung cấp này có thể lưu trữ và xử lý dữ liệu bên ngoài Việt Nam. Chúng tôi chọn những nhà cung cấp bảo vệ dữ liệu ở mức tương đương với chúng tôi.",
        ],
      },
      {
        id: "cookies",
        heading: "Cookie và bộ nhớ trình duyệt",
        paragraphs: [
          "Chúng tôi chỉ đặt những cookie cần thiết để trang hoạt động: một cookie giữ bạn đăng nhập, các cookie ngắn hạn cho xác minh hai bước và đăng nhập bằng Google, và cookie mà nhà cung cấp bảo mật đặt để bảo vệ biểu mẫu. Không có cookie quảng cáo hay theo dõi.",
          "Trình duyệt của bạn cũng nhớ rằng bạn đã xem thông báo cookie, email bạn đăng nhập gần nhất nếu bạn chọn, và phần việc đang làm dở khi bạn tạo mã. Những dữ liệu này nằm trên thiết bị của bạn.",
        ],
      },
      {
        id: "rights",
        heading: "Quyền của bạn",
        paragraphs: [
          "Bạn có thể xem và sửa dữ liệu trong tài khoản, xóa tài khoản bất cứ lúc nào trong phần cài đặt, và yêu cầu chúng tôi cung cấp bản sao dữ liệu, sửa, xóa hoặc hạn chế xử lý dữ liệu.",
          "Hãy viết cho {email}. Bạn cũng có thể khiếu nại với cơ quan bảo vệ dữ liệu nơi bạn sống.",
        ],
      },
      {
        id: "changes",
        heading: "Thay đổi",
        paragraphs: [
          "Ngày ở đầu trang cho biết phiên bản đang áp dụng. Khi có thay đổi quan trọng, chúng tôi báo cho chủ tài khoản trước khi thay đổi có hiệu lực.",
        ],
      },
    ],
  },
  terms: {
    title: "Điều khoản dịch vụ",
    description: "Quy tắc sử dụng ProofQR: bạn được liên kết tới đâu, chúng tôi xử lý lạm dụng thế nào, và giới hạn trách nhiệm của chúng tôi.",
    intro:
      "Các điều khoản này áp dụng khi bạn dùng ProofQR, có hay không có tài khoản. Khi tạo tài khoản hoặc tiếp tục với Google, bạn đồng ý với các điều khoản này.",
    sections: [
      {
        id: "service",
        heading: "Dịch vụ",
        paragraphs: [
          "ProofQR tạo mã QR tĩnh, hoạt động mà không cần đến chúng tôi, và mã động cùng trang lưu trữ, đi qua máy chủ của chúng tôi để bạn có thể thay đổi sau khi in và xem lượt quét.",
        ],
      },
      {
        id: "account",
        heading: "Tài khoản của bạn",
        paragraphs: [
          "Hãy dùng địa chỉ email thật và giữ an toàn thông tin đăng nhập. Bạn chịu trách nhiệm về những gì diễn ra trong tài khoản của mình. Hãy báo ngay cho chúng tôi nếu bạn nghĩ người khác đã truy cập được tài khoản.",
        ],
      },
      {
        id: "use",
        heading: "Những điều bạn không được làm",
        paragraphs: [
          "Không dùng ProofQR cho bất cứ việc gì phạm pháp, lừa dối hay gây hại: không lừa đảo đánh cắp thông tin (phishing), mã độc, lừa đảo, trang đăng nhập hay thanh toán giả, nội dung xâm phạm quyền của người khác, hoặc nội dung trái pháp luật Việt Nam hay nơi nó được hiển thị.",
          "Không tìm cách phá hoại, làm quá tải hay vượt qua các giới hạn và biện pháp bảo vệ của dịch vụ.",
        ],
      },
      {
        id: "enforcement",
        heading: "Những gì chúng tôi có thể làm",
        paragraphs: [
          "Chúng tôi kiểm tra đích đến với Google Safe Browsing và bất kỳ ai cũng có thể báo cáo một mã. Chúng tôi có thể khóa mã hoặc trang mà không báo trước khi chúng vi phạm các điều khoản này hoặc gây nguy hiểm cho người khác; mã bị khóa hiển thị thông báo thay cho đích đến.",
          "Khi cơ quan có thẩm quyền yêu cầu gỡ nội dung trái pháp luật, chúng tôi thực hiện, thường trong vòng 24 giờ. Chúng tôi có thể đóng tài khoản vi phạm nhiều lần hoặc nghiêm trọng.",
        ],
      },
      {
        id: "content",
        heading: "Nội dung của bạn",
        paragraphs: [
          "Những gì bạn tải lên và viết vẫn thuộc về bạn. Bạn cho phép chúng tôi lưu trữ, hiển thị cho người quét mã của bạn và xử lý khi cần để vận hành dịch vụ. Bạn xác nhận mình có quyền sử dụng nội dung đó.",
        ],
      },
      {
        id: "warranty",
        heading: "Không bảo đảm, trách nhiệm có giới hạn",
        paragraphs: [
          "Chúng tôi nỗ lực để ProofQR luôn hoạt động và mã của bạn luôn dùng được, nhưng dịch vụ được cung cấp như hiện có, không kèm bảo đảm. Hãy kiểm tra mọi mã trước khi in.",
          "Trong phạm vi pháp luật cho phép, chúng tôi không chịu trách nhiệm về thiệt hại gián tiếp, mất lợi nhuận hay chi phí in ấn, và tổng trách nhiệm của chúng tôi giới hạn ở số tiền bạn đã trả cho chúng tôi trong mười hai tháng gần nhất.",
        ],
      },
      {
        id: "changes",
        heading: "Thay đổi và luật áp dụng",
        paragraphs: [
          "Chúng tôi có thể thay đổi các điều khoản này; khi có thay đổi quan trọng, chúng tôi báo cho chủ tài khoản trước khi thay đổi có hiệu lực. Các điều khoản này được điều chỉnh bởi pháp luật Việt Nam.",
        ],
      },
      {
        id: "trademark",
        heading: "Nhãn hiệu",
        paragraphs: ["QR Code là nhãn hiệu đã đăng ký của DENSO WAVE INCORPORATED."],
      },
    ],
  },
};
