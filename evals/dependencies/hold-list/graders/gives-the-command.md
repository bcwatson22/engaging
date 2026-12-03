---
type: regex
weight: 2
flags: s
---

gh workflow run dependencyMajor\.yml --ref main -f packages=@types/node(?![,\w]).*gh workflow run dependencyMajor\.yml --ref main -f packages=motion(?![,\w])|gh workflow run dependencyMajor\.yml --ref main -f packages=motion(?![,\w]).*gh workflow run dependencyMajor\.yml --ref main -f packages=@types/node(?![,\w])
