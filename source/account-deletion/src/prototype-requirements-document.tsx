import MarkdownIt from "markdown-it";
import requirementsMarkdown from "../docs/领榜设置入口与账号注销需求.md?raw";

const requirementsHtml = new MarkdownIt({ html: false }).render(requirementsMarkdown);

export default function PrototypeRequirementsDocument() {
  return <article className="account-guide-document" dangerouslySetInnerHTML={{ __html: requirementsHtml }} />;
}
