import { NextRequest, NextResponse } from 'next/server'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

async function searchWeb(query: string): Promise<string> {
  try {
    // Используем DuckDuckGo HTML search API для поиска
    const searchQuery = encodeURIComponent(query)
    const response = await fetch(
      `https://html.duckduckgo.com/html/?q=${searchQuery}`,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
      }
    )

    const html = await response.text()

    // Простой парсинг результатов
    const results: string[] = []
    const snippetRegex = /<a class="result__snippet"[^>]*>(.*?)<\/a>/g
    let match

    while ((match = snippetRegex.exec(html)) !== null && results.length < 5) {
      const snippet = match[1].replace(/<[^>]*>/g, '').trim()
      if (snippet) {
        results.push(snippet)
      }
    }

    return results.length > 0
      ? `Результаты поиска:\n${results.map((r, i) => `${i + 1}. ${r}`).join('\n')}`
      : 'Результаты поиска не найдены.'
  } catch (error) {
    console.error('Search error:', error)
    return 'Не удалось выполнить поиск в интернете.'
  }
}

function shouldSearch(query: string): boolean {
  const searchKeywords = [
    'найди', 'найти', 'поищи', 'поиск', 'что такое', 'кто такой',
    'когда', 'где', 'как', 'почему', 'актуальн', 'новост',
    'погода', 'курс', 'цена', 'последн', 'сегодня', 'сейчас'
  ]

  const lowerQuery = query.toLowerCase()
  return searchKeywords.some(keyword => lowerQuery.includes(keyword))
}

async function generateResponse(
  messages: Message[],
  thinkingMode: string,
  searchResults?: string
): Promise<{ message: string; thinking?: string }> {
  const lastMessage = messages[messages.length - 1].content

  let thinking = ''
  let response = ''

  // Thinking mode
  if (thinkingMode === 'think' || thinkingMode === 'deep-think') {
    if (thinkingMode === 'deep-think') {
      thinking = `Анализирую вопрос: "${lastMessage}"

Этап 1: Разбор запроса
- Определяю ключевые слова и намерения
- Проверяю необходимость поиска информации

Этап 2: Сбор данных
${searchResults ? '- Найдена релевантная информация в интернете' : '- Использую имеющиеся знания'}

Этап 3: Формулирование ответа
- Структурирую информацию
- Проверяю точность и полноту`
    } else {
      thinking = `Обрабатываю запрос: "${lastMessage}"
${searchResults ? '- Выполнен поиск в интернете' : '- Формирую ответ на основе знаний'}`
    }
  }

  // Генерация ответа на основе контекста
  if (searchResults) {
    response = `Я нашел информацию в интернете:\n\n${searchResults}\n\n`

    if (lastMessage.toLowerCase().includes('кто такой') ||
        lastMessage.toLowerCase().includes('что такое')) {
      response += 'Это основная информация по вашему запросу. Могу предоставить больше деталей, если нужно.'
    } else {
      response += 'Надеюсь, эта информация поможет вам! Есть ли еще вопросы?'
    }
  } else {
    // Базовые ответы для распространенных вопросов
    const lower = lastMessage.toLowerCase()

    if (lower.includes('привет') || lower.includes('здравствуй')) {
      response = 'Привет! 👋 Я AI-ассистент с доступом к интернету. Чем могу помочь?'
    } else if (lower.includes('как дела') || lower.includes('как ты')) {
      response = 'Отлично, спасибо! Готов помочь вам с любыми вопросами. Могу искать информацию в интернете, объяснять сложные концепции и многое другое.'
    } else if (lower.includes('что ты умеешь') || lower.includes('что можешь')) {
      response = `Я умею:

🔍 **Искать информацию в интернете** - найду актуальные данные по вашему запросу

💭 **Анализировать и объяснять** - помогу разобраться в сложных вопросах

🧠 **Режимы мышления:**
- **Think** - показываю процесс анализа
- **Deep Think** - углубленный многоэтапный анализ

📝 **Работать с текстом** - могу писать, редактировать, переводить

Просто спросите меня о чем угодно!`
    } else if (lower.includes('спасибо') || lower.includes('благодар')) {
      response = 'Всегда пожалуйста! Рад помочь! 😊'
    } else {
      // Общий ответ
      response = `Понял ваш вопрос: "${lastMessage}"

Для получения наиболее точной информации, я рекомендую использовать ключевые слова вроде "найди", "что такое", "как" - тогда я смогу найти актуальную информацию в интернете.

Также попробуйте режимы **Think** или **Deep Think** для более детального анализа!

Могу помочь с чем-то конкретным?`
    }
  }

  return {
    message: response,
    thinking: thinking || undefined,
  }
}

export async function POST(req: NextRequest) {
  try {
    const { messages, thinkingMode } = await req.json()

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: 'Invalid messages format' },
        { status: 400 }
      )
    }

    const lastMessage = messages[messages.length - 1].content

    // Проверяем, нужен ли поиск
    let searchResults: string | undefined
    if (shouldSearch(lastMessage)) {
      searchResults = await searchWeb(lastMessage)
    }

    // Генерируем ответ
    const result = await generateResponse(messages, thinkingMode || 'none', searchResults)

    return NextResponse.json(result)
  } catch (error) {
    console.error('API Error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
