'use client'

import { useState, useRef, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  thinking?: string
  deepThinking?: boolean
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [thinkingMode, setThinkingMode] = useState<'none' | 'think' | 'deep-think'>('none')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: [...messages, userMessage],
          thinkingMode,
        }),
      })

      const data = await response.json()

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.message,
        thinking: data.thinking,
        deepThinking: thinkingMode === 'deep-think',
      }

      setMessages(prev => [...prev, assistantMessage])
    } catch (error) {
      console.error('Error:', error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Извините, произошла ошибка. Попробуйте еще раз.',
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex flex-col h-screen bg-gradient-to-b from-gray-50 to-white dark:from-gray-900 dark:to-gray-800">
      {/* Header */}
      <header className="border-b border-gray-200 dark:border-gray-700 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold gradient-text">AI Chat</h1>
          <div className="flex gap-2">
            <button
              onClick={() => setThinkingMode('none')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                thinkingMode === 'none'
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
              }`}
            >
              Обычный
            </button>
            <button
              onClick={() => setThinkingMode('think')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                thinkingMode === 'think'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
              }`}
            >
              Think
            </button>
            <button
              onClick={() => setThinkingMode('deep-think')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                thinkingMode === 'deep-think'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
              }`}
            >
              Deep Think
            </button>
          </div>
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto scrollbar-hide">
        <div className="max-w-4xl mx-auto px-4 py-8">
          {messages.length === 0 && (
            <div className="text-center py-12 animate-fade-in">
              <h2 className="text-4xl font-bold mb-4 gradient-text">
                Привет! 👋
              </h2>
              <p className="text-gray-600 dark:text-gray-400 text-lg mb-8">
                Я умный AI-ассистент с доступом к интернету
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl mx-auto">
                <div className="p-4 bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-xl border border-purple-200 dark:border-purple-800">
                  <div className="text-2xl mb-2">🔍</div>
                  <h3 className="font-semibold mb-1">Поиск в интернете</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Нахожу актуальную информацию в реальном времени
                  </p>
                </div>
                <div className="p-4 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl border border-blue-200 dark:border-blue-800">
                  <div className="text-2xl mb-2">🧠</div>
                  <h3 className="font-semibold mb-1">Умное мышление</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Режимы Think и Deep Think для сложных задач
                  </p>
                </div>
              </div>
            </div>
          )}

          {messages.map((message, index) => (
            <div
              key={message.id}
              className={`mb-6 animate-slide-up ${
                message.role === 'user' ? 'text-right' : 'text-left'
              }`}
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              <div
                className={`inline-block max-w-[85%] ${
                  message.role === 'user'
                    ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-2xl rounded-tr-sm px-5 py-3 shadow-md'
                    : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-2xl rounded-tl-sm px-5 py-3 shadow-sm border border-gray-200 dark:border-gray-700'
                }`}
              >
                {message.thinking && (
                  <div className="mb-3 pb-3 border-b border-gray-200 dark:border-gray-600">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="text-sm font-semibold text-purple-600 dark:text-purple-400">
                        {message.deepThinking ? '🧠 Deep Thinking...' : '💭 Thinking...'}
                      </div>
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400 italic whitespace-pre-wrap">
                      {message.thinking}
                    </div>
                  </div>
                )}
                <div className="message-content prose prose-sm dark:prose-invert max-w-none">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {message.content}
                  </ReactMarkdown>
                </div>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="mb-6 animate-fade-in">
              <div className="inline-block bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-2xl rounded-tl-sm px-5 py-3 shadow-sm border border-gray-200 dark:border-gray-700">
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input */}
      <div className="border-t border-gray-200 dark:border-gray-700 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <form onSubmit={handleSubmit} className="relative">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Напишите сообщение..."
              className="w-full px-5 py-4 pr-14 rounded-xl border-2 border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:border-purple-500 dark:focus:border-purple-400 focus:outline-none transition-colors shadow-sm"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-gradient-to-r from-purple-600 to-blue-600 text-white p-3 rounded-lg hover:from-purple-700 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="w-5 h-5"
              >
                <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
              </svg>
            </button>
          </form>
          <div className="text-center mt-2 text-xs text-gray-500 dark:text-gray-400">
            {thinkingMode === 'think' && '💭 Режим Think активен'}
            {thinkingMode === 'deep-think' && '🧠 Режим Deep Think активен - углубленный анализ'}
            {thinkingMode === 'none' && 'Выберите режим мышления выше'}
          </div>
        </div>
      </div>
    </div>
  )
}
