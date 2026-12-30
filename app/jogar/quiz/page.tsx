import { notFound } from "next/navigation"
import { QuizEditor } from "@/components/site/jogar/quiz-editor"
import { quizEditor } from "@/content/jogar"
import { sectionMetadata } from "@/lib/metadata"
import { hasSection } from "@/lib/site"

export function generateMetadata() {
  if (!hasSection("channel")) return {}
  // Luan's own tool: nothing links here and search engines stay off it.
  return { ...sectionMetadata("channel", { title: quizEditor.title, description: quizEditor.description }), robots: { index: false } }
}

/** /jogar/quiz: where the quiz's questions are written, by the channel's account only. */
export default function Page() {
  if (!hasSection("channel")) notFound()
  return <QuizEditor />
}
