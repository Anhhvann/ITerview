---
license: apache-2.0
task_categories:
- question-answering
language:
- en
pretty_name: Cybersecurity QA
data_files:
  - file: cybersecurity_qa_train.jsonl
    split: train
  - file: cybersecurity_qa_val.jsonl
    split: validation
  - file: cybersecurity_qa_test.jsonl
    split: test
---

# Cybersecurity QA

This dataset contains instruction–response pairs focused on **cybersecurity concepts**.  
It can be used for instruction-tuned fine-tuning of LLMs

## Dataset Structure

- **Format**: JSONL (`.jsonl`)  
- Each line is a JSON object with fields:
  - `instruction`: the task or question  
  - `input`: optional extra context (empty string in this dataset)  
  - `output`: the expected answer  

Example:

```json
{"instruction": "What is cybersecurity's primary purpose?", "input": "", "output": "Cybersecurity's primary purpose is to protect confidential data against cyberattacks such as accessing, changing, or destroying sensitive information."}
{"instruction": "Define cybersecurity", "input": "", "output": "The term \"cybersecurity\" refers to the collection of protection of physical and digital systems, software, and data from attackers."}