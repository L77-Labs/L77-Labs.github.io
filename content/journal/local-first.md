---
title: 把编辑台留在自己的电脑上
description: L77-Labs 的第一次工程选择，从一个人的编辑习惯开始。
titleEn: Keeping the editor on my own computer
descriptionEn: The first architectural decision for L77-Labs starts with how one person writes.
date: "2026-12-02"
category: Build Log
tags: [L77-Labs, Astro]
draft: false
bodyEn: |
  ## A local workspace

  I edit and publish from one computer. The Chinese editor and its API can therefore run on the loopback interface.

  ## A public notebook

  Readers visit static pages. GitHub stores the source and runs the build, so the public site can remain available after I close my editor.
---
## 从使用习惯开始

这个空间只有一个维护者，编辑和发布都发生在自己的电脑上。后台和 API 因此可以一起留在本机，按需启动。

## 把阅读和编辑分开

读者打开的是静态页面。内容由 GitHub 保存，发布时由 Actions 构建，关掉本机编辑器以后，前台仍然可以被访问。
