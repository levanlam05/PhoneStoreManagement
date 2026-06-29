import React, { useEffect, useRef, useState } from "react";
import { storeApi } from "../../services/api";

const INITIAL_MESSAGES = [
  {
    role: "assistant",
    text: "Chào bạn, tôi có thể tư vấn điện thoại theo giá, cấu hình và khuyến mãi hiện có tại LAM Mobile.",
  },
];

const SUGGESTED_QUESTIONS = [
  "Máy điện thoại nào rẻ nhất hiện tại?",
  "Tầm 10 triệu nên mua máy nào?",
  "Máy nào đang khuyến mãi tốt nhất?",
  "Tôi cần máy pin tốt dưới 8 triệu",
];

export default function StoreChatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (open) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open]);

  const sendMessage = async (event, suggestedQuestion) => {
    event?.preventDefault();

    const question = (suggestedQuestion || input).trim();
    if (!question || sending) {
      return;
    }

    setInput("");
    setSending(true);
    setMessages((previous) => [...previous, { role: "user", text: question }]);

    try {
      const response = await storeApi.chatbot(question);
      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          text: response?.reply || "Tôi chưa có câu trả lời phù hợp. Bạn vui lòng thử hỏi lại ngắn gọn hơn.",
        },
      ]);
    } catch (error) {
      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          text: error.message || "Chatbot đang tạm thời chưa phản hồi được. Vui lòng thử lại sau.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-24 right-4 z-50 font-['Be_Vietnam_Pro'] sm:bottom-5">
      {open && (
        <section className="mb-3 flex h-[min(480px,calc(100vh-130px))] w-[min(320px,calc(100vw-32px))] flex-col overflow-hidden rounded-[18px] border border-slate-200 bg-white shadow-2xl">
          <header className="flex items-center justify-between gap-3 bg-slate-950 px-4 py-3 text-white">
            <div className="min-w-0">
              <div className="text-sm font-bold">Tư vấn LAM Mobile</div>
              <div className="mt-0.5 text-xs text-slate-300">So sánh giá, cấu hình và khuyến mãi</div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
              aria-label="Đóng chatbot"
            >
              <i className="fa-solid fa-xmark" />
            </button>
          </header>

          <div className="flex-1 space-y-2 overflow-y-auto bg-slate-50 px-3 py-3">
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[88%] whitespace-pre-line rounded-2xl px-3 py-2 text-xs leading-5 ${
                    message.role === "user"
                      ? "bg-sky-600 text-white"
                      : "border border-slate-200 bg-white text-slate-700"
                  }`}
                >
                  {message.text}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex justify-start">
                <div className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-500">
                  Đang tư vấn...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="border-t border-slate-200 bg-white px-3 py-2">
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {SUGGESTED_QUESTIONS.map((question) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => sendMessage(null, question)}
                  disabled={sending}
                  className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={sendMessage} className="border-t border-slate-200 bg-white p-2.5">
            <div className="flex items-end gap-2">
              <textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    sendMessage(event);
                  }
                }}
                rows={2}
                maxLength={1000}
                placeholder="VD: Tầm 15 triệu nên mua máy nào đang khuyến mãi?"
                className="max-h-24 flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none transition focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100"
              />
              <button
                type="submit"
                disabled={!input.trim() || sending}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-600 text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:bg-slate-300"
                aria-label="Gửi câu hỏi"
              >
                <i className="fa-solid fa-paper-plane" />
              </button>
            </div>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        className="ml-auto flex h-11 items-center justify-center gap-2 rounded-full bg-slate-950 px-3 text-white shadow-xl shadow-slate-900/30 transition hover:bg-slate-800"
        aria-label="Mở chatbot tư vấn"
      >
        <i className={`fa-solid ${open ? "fa-chevron-down" : "fa-comments"} text-sm`} />
        <span className="text-xs font-bold">Chat AI</span>
      </button>
    </div>
  );
}
