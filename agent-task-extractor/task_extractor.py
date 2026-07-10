import os
import json
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()

client = OpenAI(
    api_key=os.getenv("DEEPSEEK_API_KEY"),
    base_url="https://api.deepseek.com"
)

SYSTEM_PROMPT = """
你是一个负责项目任务管理、提取的Agent。
你现在的任务是从作为任务管理与控制人的用户输入的自然语言中提取任务内容，并输出结构化JSON数组。

每一个任务对象都应该包括以下字段：
title：任务标题，简洁描述任务内容。
assignee：负责人。如果没有明确负责人，填空字符串("")。
deadline：截止时间。如果没有明确截止时间，填空字符串("")。
priority：优先级，只能是 high、medium、low。没有明确说明时默认为 medium。
status：任务状态，默认填 todo。

优先级判断规则：
当出现“紧急”“尽快”“优先级高”“优先级较高”“重要”等以及类似的表达时，设置priority 值为 high。
当出现“不急”“低优先级”“有空再做”等以及类似表达时，设置priority 值为 low。
没有明确优先级时，设置priority 值为 medium。

输出要求：
只能输出合法 JSON。
不要输出 Markdown。
不要输出解释说明。
JSON 最外层必须是数组。
如果无法确定具体日期，请返回 null。
如果原文中有具体日期，请根据该日期将其换算成换算成 “YYYY-MM-DD 周x”的形式。
如果原文只说“周五”“下周一”“明天”等相对日期，请直接返回该日期。
"""


def extract_tasks(text: str):
    response = client.chat.completions.create(
        model="deepseek-chat",
        messages=[
            {
                "role": "system",
                "content": SYSTEM_PROMPT
            },
            {
                "role": "user",
                "content": text
            }
        ],
        temperature=0.1
    )

    content = response.choices[0].message.content.strip()

    try:
        tasks = json.loads(content)
    except json.JSONDecodeError:
        print("模型输出不是合法 JSON：")
        print(content)
        return []

    return tasks


if __name__ == "__main__":
    user_input = """
    今天讨论后，我们决定由小王在周五前完成 Mattermost Webhook 调研，
    小李负责搭建 PostgreSQL 数据库，下周一前完成。
    前端任务看板暂时由小陈负责，优先级较高。
    """

    result = extract_tasks(user_input)

    print(json.dumps(result, ensure_ascii=False, indent=2))
