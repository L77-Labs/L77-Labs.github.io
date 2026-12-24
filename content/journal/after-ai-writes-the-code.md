---
category: Engineering
featured: false
draft: false
title: AI 写完代码之后，我开始把更多时间花在别的地方
description: AI 正在改变软件开发中的工作重心。当代码实现越来越快，任务边界、上下文管理、修改验证和系统复杂度控制开始占据更多注意力。本文结合真实开发经历，探讨 AI 辅助开发带来的工程变化，以及如何让自动化执行真正形成可靠的质量闭环。
tags:
  - AI Coding Agent Engineering Software Engineering Code Review Engineering Practices
cover: media/eb2711bdf5f07610f26dcee8a0753610ac713c4b197810ed9579a1e3712a8187.png
seoTitle: AI 写完代码之后，我开始把更多时间花在别的地方 | L77-Labs
seoDescription: AI 正在改变软件开发的工作重心。本文结合实际开发经历，探讨任务边界、上下文管理、工程验证和系统复杂度控制。
titleEn: After AI Writes the Code, I Find Myself Spending More Time Elsewhere
descriptionEn: AI is changing where engineering effort goes. As implementation becomes faster, task boundaries, context management, verification, and system complexity require more attention. Drawing on real development experience, this article explores how AI-assisted development is reshaping engineering work and why connecting automated tools is not enough to guarantee a reliable quality loop.
bodyEn: |-
  # After AI Writes the Code, I Find Myself Spending More Time Elsewhere

  Sometimes, an AI coding tool can complete a code change in just a few minutes.

  What takes more time is figuring out exactly what it has done.

  Did it go beyond the intended scope?

  Did it affect other modules?

  Is the original behavior still intact?

  And does the generated code actually solve the problem we started with?

  AI is making implementation faster, but software development is not becoming proportionally easier.

  More of my time is simply going elsewhere.


  ## As Coding Gets Faster, Task Boundaries Matter More

  I once ran into a fairly typical situation.

  An AI-assisted development session had been running for a long time, with multiple task switches and several rounds of context compaction.

  At first, each task was clear.

  But as more work accumulated in the conversation, previously completed tasks, unresolved changes, and earlier discussions started finding their way back into the current context.

  At that point, even a simple instruction like:

  > Continue.

  was no longer specific enough.

  Continue with the current change?

  Pick up an earlier unfinished check?

  Or revisit a workstream that had already been completed several rounds ago?

  As humans, we can often infer what we mean from the surrounding context. But for an AI system carrying a large amount of historical context, that ambiguity can easily be amplified.

  The AI may rescan previous changes, repeat checks that have already been completed, or gradually expand the scope of the current task.

  A change that should have involved only a few files can end up pulling in an increasingly large amount of unrelated context.

  The code is still being generated quickly. What starts to get out of control is the task itself.

  Since then, I've paid more attention to explicitly clarifying a few things whenever a task changes:

  What exactly are we trying to solve right now?

  What is allowed to change?

  What is explicitly outside the scope of this task?

  And what evidence will tell us that the work is actually complete?

  These questions may not sound like traditional coding work, but the more deeply AI participates in development, the more important they become.

  In conventional development, developers usually have a direct understanding of the implementation process. They know what they are changing, why they are changing it, and which parts of the system should remain untouched.

  When more implementation work is delegated to AI, some of that implicit understanding needs to become explicit.

  Task boundaries are no longer just part of a requirements document. They influence what context the AI reads, which files it modifies, and whether it should continue pursuing issues from earlier tasks.

  **Defining the task itself is becoming part of the engineering work.**


  ## Completing the Code Does Not Mean Completing the Task

  AI can easily create the impression that a task is finished.

  The files have changed.

  The code runs.

  The tests pass.

  The terminal shows no errors.

  From the surface, everything looks complete.

  But these things only show that certain execution checks have passed. They do not necessarily prove that the original problem has been solved.

  A change might pass tests within one module while altering behavior that another module depends on.

  A new feature might work as expected but introduce duplicated logic into the existing architecture.

  A bug might appear to be fixed when the implementation has only worked around the symptom rather than addressing its actual cause.

  Sometimes, AI can complete exactly what we asked it to do, only for us to realize that the original task was not defined accurately enough.

  That's why I now try to distinguish two stages more deliberately:

  **Implementation**

  and

  **Acceptance.**

  Implementation asks:

  > Has the code changed as requested?

  Acceptance asks:

  > Do these changes actually solve the problem without introducing unacceptable new issues?

  The first concerns the execution result. The second concerns whether the actual goal has been achieved.

  They are not quite the same thing.


  ## As AI Takes on More Execution, Verification Needs to Change Too

  If AI is only completing a few lines of code, it is usually easy to keep track of what has changed.

  But when it starts implementing entire features, modifying multiple files, or analyzing errors and attempting further fixes on its own, we become less directly aware of everything happening during execution.

  At that point, manually reviewing every single line of code is not necessarily the best solution. Doing so too extensively would quickly undermine the efficiency that automation is supposed to provide.

  What matters more is establishing a verification process that is independent of the code-generation process.

  For example:

  - Use diffs to identify exactly what changed.
  - Check whether tests cover the key behaviors affected by the modification.
  - Identify areas that remain unverified and potential impacts beyond the intended scope.
  - Check for unnecessary dependencies or architectural changes.
  - Preserve rollback and recovery options when a change fails.

  Not all of this needs to be done manually, but verification should be supported by clear evidence rather than relying entirely on the AI's own description of its work.

  Some projects are already exploring ways to connect code review, automated testing, remediation, and subsequent verification.

  For example, [OpenHands' Verification Stack](https://www.openhands.dev/blog/20260506-the-verification-stack) brings together agent-execution checks, code review, QA, and automated iteration within a broader workflow.

  This reflects a shift in AI-assisted development: moving beyond code generation toward more comprehensive engineering quality workflows.

  But there is an important distinction here:

  **Automating each stage does not automatically make the entire loop reliable.**

  Does the audit catch the issues that actually matter? Does a fix introduce new risks? Do the tests cover real behavior? Does final acceptance correspond to the original task requirements?

  These questions still require independent verification.

  Connecting several tools may be enough to make a workflow run. Making the entire process produce trustworthy, traceable results is what turns it into a reliable engineering loop.

  I've also been working on connecting auditing, remediation, follow-up reviews, and acceptance into a more complete engineering workflow.

  The overall approach and responsibilities are becoming clearer. The next step is to validate its reliability through real projects and across different development scenarios.

  **We cannot assume a system is correct simply because AI finished implementing it quickly.**


  ## Lower Implementation Costs Do Not Make Complexity Disappear

  There is another effect of AI that is easy to overlook:

  It makes adding things much easier.

  In the past, implementing a new feature required a meaningful amount of development time. That cost itself often forced us to pause and ask: Do we really need this?

  Now, an idea can become a working implementation in a relatively short time.

  Simply trying something out is no longer particularly difficult.

  That creates enormous room for experimentation.

  But it also makes it easier for systems to accumulate new modules, abstractions, configurations, and features.

  Each addition may seem reasonable on its own. Over time, however, the system can become increasingly difficult to understand.

  Lower code-generation costs do not automatically reduce long-term maintenance costs, cognitive overhead, or system complexity.

  Especially when AI can implement requirements quickly, a lack of judgment about feature necessity and architectural consistency can allow avoidable complexity to enter the system just as quickly.

  Sometimes, the more important question is not what else we can add, but whether the things already there are actually necessary.

  **When adding features becomes easier, knowing what not to add becomes an increasingly important engineering judgment.**


  ## AI-Assisted Development Is Redistributing Engineering Effort

  Looking back at the development process, the change is about more than implementation speed.

  A large part of traditional software development was spent turning requirements into code.

  AI is now taking on an increasing share of that work.

  Meanwhile, problem definition, task boundaries, context management, impact analysis, verification, and acceptance are taking up more attention.

  None of these activities are new. They simply become more visible when implementation no longer consumes as much of our time.

  AI is not making engineering work disappear.

  It is changing how engineering effort is distributed, as well as how developers participate in the process.

  Developers no longer need to be directly involved in every implementation step. But they still need to understand important changes, judge whether modifications make sense, and ensure that the system does not gradually become harder to control.


  I no longer consider how quickly AI can write code to be the most important measure.

  What matters more to me is whether it actually understands the task, whether its changes stay within the intended boundaries, and whether the results can stand up to verification.

  Some code, even when generated quickly, may not be worth keeping. Some changes, even after passing tests, may still deserve another look.

  Code is becoming easier to write, but that does not make engineering judgment any less demanding.

  **I now spend more time asking whether these changes are worth making in the first place, and whether they actually make the system better rather than simply more complex.**
coverEn: media/dcc90a2d8472ecfbd31d3300dcf277636182e229cd529421298e9c4604874e59.png
seoTitleEn: After AI Writes the Code, I Find Myself Spending More Time Elsewhere | L77-Labs
seoDescriptionEn: AI is reshaping software engineering. Explore task boundaries, context management, verification, and system complexity in AI-assisted development.
content_id: after-ai-writes-the-code
englishPublished: true
slugZh: after-ai-writes-the-code
date: '2026-12-23'
related_projects: []
open_questions: []
slugEn: after-ai-writes-the-code
dateEn: '2026-12-23'
open_questions_en: []
---
# AI 写完代码之后，我开始把更多时间花在别的地方

有时候，AI 编程工具几分钟就能完成一个修改。

真正花时间的，反而是接下来确认它到底做了什么。

有没有超出原本的范围？

有没有影响其他模块？

原来的逻辑还在不在？

生成的代码是否真的解决了最开始的问题？

AI 让代码实现变得越来越快，但开发过程并没有因此按同样的比例变轻松。

只是时间开始被花在了别的地方。


## 写代码越来越快，任务边界反而更值得认真对待

之前遇到过一个比较典型的情况。

一次 AI 辅助开发会话持续了很久，中间经历了多次需求切换，也发生过上下文压缩。

最开始，每一件事都很明确。

但随着历史工作线不断累积，一些已经结束的任务、尚未处理的修改，以及之前讨论过的问题，开始重新进入当前上下文。

这个时候，一句很简单的：

> 继续。

其实已经不再是一个足够明确的指令。

「继续」到底是在继续当前修改？

继续之前遗留的检查？

还是重新处理某一条已经在几轮之前结束的工作线？

对人来说，我们可能很自然地知道自己指的是什么。但对于一个已经承载了大量历史上下文的 AI 系统，这种模糊很容易被放大。

AI 可能重新扫描历史修改，重复检查已经完成的工作，甚至逐渐扩大当前任务的范围。

一个本来只需要修改几个文件的问题，最后开始牵扯越来越多的上下文。

代码依然生成得很快，真正开始失控的却是任务本身。

后来，我开始更加重视每次需求切换时重新明确几件事：

当前真正要解决的问题是什么？

这次允许修改到哪里？

哪些事情明确不属于当前任务？

最终应该通过什么证据判断它已经完成？

这些问题听起来不像传统意义上的写代码，但 AI 参与得越深，它们反而越重要。

以前，开发者通常能够直接掌握实现过程。自己知道正在改什么、为什么这样改，以及哪些地方应该保持不变。

当越来越多实现工作交给 AI，这些原本隐含在人的工作记忆里的信息，就需要变得更加明确。

任务边界不再只是需求描述，它还影响 AI 应该读取哪些上下文、修改哪些文件，以及是否应该继续追踪历史问题。

**任务定义本身，也开始成为工程的一部分。**


## 代码完成，并不等于任务完成

AI 很容易给人一种「事情已经做完了」的感觉。

文件改了。

代码能运行。

测试通过了。

终端里没有错误。

从表面看，任务似乎已经结束。

但这些只能说明部分执行结果符合预期，并不能直接证明最初的问题已经得到解决。

一次修改可能通过当前模块的测试，却改变了其他模块依赖的行为。

一个新增功能可以正常工作，却在原有架构中引入了重复逻辑。

某个 Bug 看起来被修复了，但实际只是绕开了症状，并没有处理真正的原因。

甚至有时候，AI 非常顺利地完成了我们要求它完成的任务，最后才发现，一开始给它的任务本身就不够准确。

所以，我现在会更加刻意地区分两个阶段：

**实现（Implementation）**

和

**验收（Acceptance）。**

实现关注的是：

> 代码是否按照要求发生了变化？

验收关注的是：

> 这些变化是否真正解决了问题，并且没有引入不可接受的新问题？

前者关注执行结果，后者关注实际目标。

两者并不是一回事。


## 当 AI 承担更多执行，验证方式也需要改变

如果 AI 只是补全几行代码，人通常很容易知道它做了什么。

但当它开始一次性完成一个完整功能、跨多个文件修改系统，甚至自己分析错误并继续修复时，人对整个执行过程的直接感知就会越来越少。

这时候，逐行重新检查所有代码并不是最理想的解决方式。那样很快就会抵消自动化带来的效率。

更重要的是建立一套独立于代码生成过程的验证机制。

例如：

- 通过修改前后的 Diff，确认实际发生了哪些变化；
- 检查测试是否覆盖了这次修改涉及的关键行为；
- 识别尚未验证的部分和潜在影响范围；
- 检查是否引入了不必要的依赖或架构变化；
- 为失败的修改保留回滚和恢复能力。

这些事情并不一定都需要人工完成，但验证过程应该有明确的依据，而不是完全依赖 AI 对自己工作结果的描述。

现在，已经有一些项目开始尝试把代码审查、自动化测试、问题修复和再次验证连接起来。

例如，OpenHands 发布的 [Verification Stack](https://www.openhands.dev/blog/20260506-the-verification-stack)，就尝试将 Agent 执行过程检查、代码审查、QA 和自动迭代纳入同一套工作流。

这说明，AI 辅助开发正在从单纯的代码生成，逐渐走向更完整的工程质量闭环。

但这里还有一个值得注意的区别：

**各个环节具备自动化能力，并不意味着完整闭环就一定可靠。**

审计是否发现了真正重要的问题，修复是否引入了新的风险，测试是否覆盖了实际行为，以及最终验收是否对应最初的任务目标，这些问题仍然需要独立验证。

把几个工具连接起来，只是让流程跑通；让整个流程产生可信、可追溯的结果，才是真正的工程闭环。

最近也在尝试把审计、修复、复审和验收连接成更完整的工程流程。基本思路和职责边界已经逐渐清晰，接下来更重要的是通过真实项目持续验证它的可靠性，以及在不同开发场景下的适用性。

**不能因为 AI 很快完成了实现，就默认系统已经正确。**


## 实现成本下降之后，复杂性并没有一起消失

AI 还有一个容易被忽略的影响：

它让增加东西变得太容易了。

过去，一个新功能需要投入不少开发时间。这种成本本身会迫使我们停下来考虑：真的需要它吗？

现在，一个想法可能在很短时间内就能变成一个可运行的实现。

先做出来看看，似乎已经不是什么困难的事情。

这当然带来了很大的创造空间。

但另一面是，系统也更容易不断堆积新的模块、抽象、配置和功能。

每一个单独看起来都很合理，累积起来，却可能让整个系统越来越难理解。

代码生成成本下降，并不意味着长期维护成本、认知成本和系统复杂度也同步下降。

尤其是在 AI 能够快速实现需求之后，如果缺少对功能必要性和架构一致性的判断，原本可以避免的复杂性也可能很快进入系统。

所以，有时候真正需要考虑的，不是还能增加什么，而是现有的东西是否真的有必要。

**当增加功能变得容易之后，不增加什么，也开始变成一种更重要的工程判断。**


## AI 辅助开发正在重新分配工程时间

回头看整个开发过程，会发现变化的不只是代码实现速度。

过去，开发过程里很大一部分时间花在把需求变成代码。

现在，AI 正在承担其中越来越多的工作。

与此同时，问题定义、任务边界、上下文管理、修改影响分析、验证和验收，开始占据更多注意力。

这些工作以前当然也存在，只是当实现本身占据大量时间时，它们没有现在这么显眼。

AI 并没有让工程工作消失。

它改变的是不同工程活动之间的时间分配，以及开发者参与这些活动的方式。

人不再需要始终直接参与每一项实现，但仍然需要理解重要变化、判断修改是否合理，并确保整个系统没有因为这些变化而逐渐失去可控性。


我现在已经不太把「AI 写代码有多快」当作最重要的指标。

更在意的是，它是否真正理解了当前任务，修改是否停在应该停的位置，以及最终结果能不能经得起验证。

有些代码即使很快生成，也未必值得保留；有些修改即使通过了测试，也可能需要重新审视。

代码越来越容易写，但这并不意味着工程判断也可以变得简单。

**我现在花更多时间确认的，是这些变化到底值不值得发生，以及它们有没有让系统变得更好，而不是仅仅变得更复杂。**
