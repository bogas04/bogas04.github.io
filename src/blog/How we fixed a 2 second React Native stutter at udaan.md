---
title: How we fixed a 2-second React Native stutter at udaan
description: A small, careful debugging effort that made a painful interaction feel responsive again.
date: "2025-07-30T00:00:00Z"
categories: []
keywords: [react-native, react, performance, debugging, udaan]
slug: ""
---

*Originally published on [udaan engineering](https://medium.com/engineering-udaan/how-we-solved-a-2s-stutter-caused-by-re-rendering-react-components-5b852ca1852a). This is an archive of the original article.*

## How we solved a 2s+ stutter caused by re-rendering React components

![Illustration from the original article](/img/blog/udaan-stutter-archive-01.webp)

### TL;DR

- Add to Cart interaction in our React Native app developed a **2-second UI lag** due to accumulating tech-debt and improper usage of context and redux.

- [`react-scan`](https://react-scan.com/) while really amazing, was too good for our app's chaotic re-render patterns; using **React DevTools' "Highlight Updates" with video recording** helped in pinpointing the issue better.

- Careful refactor of context usage into multiple granular custom hooks in one file and then replacing those with `useSelector` **hooks and** [`batch`](https://react-redux.org/api/batch)**ing** helped us reduce frequency of re-renders 14 times over.

- **React Compiler** further reduced the problem horizontally by reducing the breadth of components that re-rendered.

**Disclaimer:** This post is touched up using LLM tools.

Before we begin, let’s first understand the problem we are trying to solve. We started receiving user reports about how our add to cart button felt slow and unresponsive. Originally the cart APIs were quite latent, so the original diagnosis was written off as a “backend issue” and we added a loading bar to give immediate feedback to the user. However, as the latency was reduced, another problem surfaced. Notice how the loading bar stutters and gets stuck and the footer doesn’t update for good 2 seconds? Yeah, this post is about solving that with minimal code changes.

[Watch the original video](https://www.youtube.com/shorts/AI7-GsQF2b8 "Embed video"). Notice how the loading bar stutters and gets stuck and the footer doesn’t update for good 2 seconds

### Making Our React Native App Faster

Ever notice your app slow down, even for a moment? That little pause is a gateway to your users bouncing off of your app. This is especially bad when your user is trying to actually transact, like adding items to their cart or completing a purchase. These delays, often caused by too many screen updates and heavy calculations, make users frustrated, reduce how much they use the app, and can even make them think less of your product. In this post we go over how we made key interactions **2850ms faster** by controlling re-renders of our React application.

### How did we get here: Compounding works both ways

Small design choices and incremental feature additions can quietly compound into significant performance problems over time.

At first, we used **Redux** for managing our app’s data. To simplify interactions, an abstraction layer was introduced using React’s **Context API**. This was not a logical, well-thought-out architectural choice; rather, it was a decision made in haste, driven by the immediate pursuit of shipping features quickly.

However, this decision began to obscure the underlying complexity. The problem was, for every re-render caused by redux store update, context was adding another re-render to update its own value.

**Over two years**, as new features were added and existing logic grew, it became increasingly straightforward to add more state-related logic directly within this Context-wrapped Redux setup. The result? Instead of a single, atomic update to our Redux store, a seemingly simple action like “Add to Cart” could trigger **14 back-to-back store updates and re-renders**. Each dispatch, though individually small, contributed to a cascade of UI updates, monopolizing the main thread and leading to noticeable stutters. This illustrates a critical lesson: taking the easy route now can lead to major headaches later.

This insidious degradation is a bit like the “boiling frog” story. Maybe an interaction first had a tiny **100ms lag**. Then it slowly grew to **250ms**, then **800ms**. Developers might have felt something was a bit off, but with constant deadlines for new features, it was hard to argue for time to fix a small 100–200ms problem.

#### Measure twice, cut once

Finding exactly what was causing these problems and how big they were was crucial. We first tried using [`react-scan`](https://react-scan.com/) for performance insights. While `react-scan` is a very powerful and robust tool, the sheer volume and chaotic nature of re-renders occurring across our application meant its detailed output, though accurate, was too overwhelming to quickly pinpoint specific culprits in *our* particular scenario (oof!).

[Watch the original video](https://www.youtube.com/watch?v=oWcN4Jcrlmw "Embed video"). Observe the significant lag and the widespread flashing of react-scan, indicating numerous re-renders across the entire screen

Our breakthrough came from a more direct, visual approach. We used **React DevTools’ “Highlight Updates”** feature. This tool visually showed us what was updating on screen. We combined this with recording a video of the “Add to Cart” task on a test phone. By looking at the exact moment right after the action, we clearly saw which parts of the screen were redrawing and, most importantly, *how many times*.

![Screenshot of the app showing every element with a bright golden label “View x14” “Path x13” etc. where the first part is the name of the component and the x14 is the number of times that component re-rendered.](/img/blog/udaan-stutter-archive-02.webp)

*Screenshot of the app showing every element with a bright golden label “View x14” “Path x13” etc. where the first part is the name of the component and the x14 is the number of times that component re-rendered.*

We could also see in the Chrome Performance Dev Tools an undeniable visual proof of **2246ms** delay on moderately slow phones during critical user flows.

![Chrome Performance Dev Tools showing a massive 2.2s stutter, all that time spent in scripting.](/img/blog/udaan-stutter-archive-03.webp)

*Chrome Performance Dev Tools showing a massive 2.2s stutter, all that time spent in scripting.*

This gave us the clear reason we needed to dedicate time to fix it. That annoying, jagged mountain in our performance graph, showing 14 back-to-back updates, told the whole story.

Crucially, having this reliable measurement technique not only exposed the problem but also gave us a precise target for our code changes. We’ll see how this simple janky measurement ended up being a great metric.

### How we fixed it with minimal changes

It’s easy to give in to the desire to grab shiny tools when posed with such issues. Maybe we should migrate to [zustand](https://github.com/pmndrs/zustand)? Maybe we should upgrade to react 19 and use [use](https://react.dev/reference/react/use)? Maybe we should enable React Compiler everywhere? Maybe we should rewrite entire state logic in [redux toolkit](https://redux-toolkit.js.org/)? But when dealing with production code, it’s often in your best interest to find minimal fixes for your problems to reduce the maintenance and QA load, and actually ship the fixes in realistic timelines.

Our plan involved three key steps:

#### 1. Cleaner Code and Switching to Redux: Setting Up for Speed

For *context*, whenever the value in a [React Context](https://react.dev/learn/passing-data-deeply-with-context) changes, all the [Context.Consumers](https://react.dev/reference/react/createContext#consumer) and components surrounding [useContext](https://react.dev/reference/react/useContext) re-render, regardless of which part of that value updated. You may find this [excellent post by Nadia](https://www.developerway.com/posts/react-re-renders-guide) to be quite valuable in understanding the nuances of React re-renders. If you really have to use context, consider splitting each key of object into its own individual Context.

In our case, not only we had a huge object in context, we also were then saving it to redux. This meant, that we were paying 2x the price of state updates due to the unnecessary context layer in between. We didn’t really need to “fix” context usage, we could just remove it, as we already had redux in place.

To make our lives easy, our first step to solving the problem was a big code cleanup. We started by finding all the places where `useContext()` was used directly and made sure they all went through specific, smaller custom hooks. For example, lines like

```js
const {
  cartItems,
  activeCategoryId,
  cartCoupons,
  // and so on...
} = useContext(CartContext);
```

became

```js
const cartItems = useCartItems();
const activeCategoryId = useCartActiveCategoryId();
const cartCoupons = useCartCoupons();
```

This careful work limited **all direct** `useContext` **calls to just one single, dedicated file**. It’s a nice refactoring technique that helps you isolate your problem to one file. This didn't change how our data was managed right away, but it created a clear, traceable path for data flow and paved the way for more impactful optimizations. Putting the problem code into one file was a major reason we could fix it so fast.

After this cleanup, the next logical step was to replace the `useContext` calls with **Redux's** `useSelector` **hook**.

```js
function useCartItems() {
  const cartItems = useContext(CartContext).cart.cartItems;
  return cartItems;
}

function useCartActiveCategoryId() {
  const activeCategoryId = useContext(CartContext).activeCategoryId;
  return activeCategoryId;
}

function useCartCoupons() {
  const cartCoupons = useContext(CartContext).cartCoupons;
  return cartCoupons;
}

// became

function useCartItems() {
  const cartItems = useSelector(store => store.cart.cartItems);
  return cartItems;
}

function useCartActiveCategoryId() {
  const activeCategoryId = useSelector(store => store.cart.activeCategoryId);
  return activeCategoryId;
}

function useCartCoupons() {
  const cartCoupons = useSelector(store => store.cart.cartCoupons);
  return cartCoupons;
}
```

Switching from context to redux alone reduced the re-renders two-fold, and the granular hooks now only asked for the specific bits of Redux data they needed, and had no React Context to worry about. This stopped unnecessary redraws when other parts of the data changed.

> One could argue that it would be nice if React team to [add selectors](https://github.com/facebook/react/pull/20646) to the context API itself, but it looks like they’re taking a [different approach](https://x.com/acdlite/status/1741188563926962190) by letting you use `use(context)` inside of an `useMemo` , which also means it could get optimized by React compiler in the future.As of July 2025, `use(context)` has shipped in React 19 but not the part where you can use it within `useMemo` and get it to recompute automatically. I think the idea has merit as it bypasses the code-smell of selectors and lets compilers take care of it. Alternatively, selectors too could be written by compilers, so there’s that.

**Key takeaway:** By limiting Context use and switching to specific `useSelector` hooks, we halved the re-renders caused due to improper usage of React context.

#### 2. Using Redux Batching: Combining Updates

With the Redux selectors properly in place, we quickly found situations where several related actions were being sent out very fast upon add to cart action. Like before, the problem grew over time.

```js
// day 1
function onAddToCart () {
  dispatch(someAction());
}

// 2 years later
function onAddToCart () {
  dispatch(defaultValues());
  // someRandomCommentedCodeCozWhyNot();
  dispatch(resetSomeOtherValues());
  someTelemetryCode();
  dispatch(someAction());
  if (someCondition) {
    dispatch(someOtherAction());
    if (userConditon) {
      someOtherTelemetryCode();
      dispatch(newUserConditionAction());
    }
  }
  someFunctionThatCallsDispatchInternally();
  dispatch(newFeatureAction());
}
```

Ideally all your business logic should be written in your reducer, or even better, in a separate service file, but in practice this falls apart if not properly enforced, especially with changing business requirements that prevent you from creating perfect abstractions. Luckily, we can solve this without rewriting any business logic.

While modern React (version 18 and newer) and recent `react-redux` updates automatically batch state updates, our older **React Native** version in the app meant we couldn't just wait for a big platform update to benefit. The urgency of fixing this massive stutter without an equally massive QA pass prompted us to specifically use **Redux Batching** with the `batch` function from `react-redux`. Simply wrapping `onAddToCart` in `batch` was enough to substantially bring down the re-renders.

This resulted in a **6x reduction in screen redraws** compared to just using Redux before, and an amazing **14x reduction** from our original, unoptimized state. Our performance graph, which once showed a long, bumpy line from 14 fast updates and redraws, now had one short, sharp peak for a single, larger redraw. We literally watched the bottleneck shrink.

![Before vs After of Chrome Dev Tools. We can see a much smaller mountain of “Scripting” time in the graph, with the time reduced from 2246ms to 321ms. There’s still scope for improvement but this is a dramatic W.](/img/blog/udaan-stutter-archive-04.webp)

*Before vs After of Chrome Dev Tools. We can see a much smaller mountain of “Scripting” time in the graph, with the time reduced from 2246ms to 321ms. There’s still scope for improvement but this is a dramatic W.*

**Key takeaway:** Explicit Redux batching was a crucial manual intervention for our React Native application. It let us deliver immediate, critical performance improvements via OTA updates, greatly improving user interaction responsiveness.

#### 3. Getting Ready for React Compiler: Automatic Optimizations

So far we’ve been tackling the frequency of updates, but there’s another issue that’s quite apparent in the screenshot of re-renders. Components that shouldn’t re-render, were re-rendering. Think of all the Svg Icons, the titles. Traditionally this is fixed by manually polluting your codebase with [useMemo](https://react.dev/reference/react/useMemo), [useCallback](https://react.dev/reference/react/useCallback) and [memo](https://react.dev/reference/react/memo). Any sane person can tell you that this is a crazy whack-a-mole game. Enter [**React Compiler**](https://react.dev/learn/react-compiler). This babel plugin (it’s being ported to [swc](https://react.dev/blog/2025/04/21/react-compiler-rc#swc-support-experimental) soon) automatically detects dependency of variables within your React components and “memoizes” them. You can play with it [here](https://playground.react.dev/). In fact, that’s what we did first to identify potential gains before setting up react-compiler for our project.

It’s important to know that while it stops *unnecessary* screen redraws by smartly optimizing components, it doesn’t remove the *fundamental reasons* for redraws (like when data or properties legitimately change). In our specific case, our original code was intentionally triggering 7 separate redux dispatches, and then doubling that with setting it in context, effectively *compounding* the redraw problem. I doubt the compiler can fix that big error of judgement, but it can surely reduce the blows of that suboptimal architectural decision.

By adding the React Compiler to our Bolt Design System (our internal library of components), we unlocked the potential for automatic speedups. For some of our Bolt components, this has already led to **zero redraws** in certain update situations, greatly reducing their contribution to the overall work the app has to do. We were careful, though. Adding a tool that changes how our app runs at the compilation stage can be risky in a large, existing codebase. To lower this risk, we decided to enable the React Compiler **only within our separate, isolated Bolt component library**. This allowed us to thoroughly test its effects on a small set of frequently used components, building confidence before thinking about using it more widely. This also paves the way for devs to simply drop reusable components in the library without explicitly adding `useMemo` or `useCallback` . To be honest, it isn’t even practical to ensure referential stability when you’re dealing with 10+ props for some components. This is where React Compiler shines, and [fine-grain reactivity frameworks](https://dev.to/ryansolid/a-hands-on-introduction-to-fine-grained-reactivity-3ndf) outshine React.

**Key takeaway:** The React Compiler offers powerful, automatic optimizations to stop unnecessary redraws, however it can’t solve logic that deliberately causes re-renders. Now that we’ve fixed the fundamental issue, future gains will come from effective usage of the React compiler.

### The Result: A More Responsive User Experience

![Four screenshots of the search page with “highlighted updates” enabled in react dev tools. First image says “On Project Start” and shows almost every element in the screen re-rendering 13–14 times with a bright yellow color, implying costly re-renders. Second image says “Context -> Redux, 14 -> 6 re-renders” and has reduced frequency of re-renders (from 14 to 7) with a darker shade of yellow, implying less costly re-render. Third image says “react-compiler for bolt-components, 0 re-renders for some components”, and with this some icons, images and text fields have disappeared from re-render labels and the color is still darker shade of yellow. Fourth image says “redux batching 6 -> 1 re-renders”, here everything has is re-rendering only once and the color has changed to teal color, implying cheap re-renders. There is still scope for improvement as many elements are still re-rendering, but it’s a long way from “Project start”.](/img/blog/udaan-stutter-archive-05.webp)

*Four screenshots of the search page with “highlighted updates” enabled in react dev tools. First image says “On Project Start” and shows almost every element in the screen re-rendering 13–14 times with a bright yellow color, implying costly re-renders. Second image says “Context -&gt; Redux, 14 -&gt; 6 re-renders” and has reduced frequency of re-renders (from 14 to 7) with a darker shade of yellow, implying less costly re-render. Third image says “react-compiler for bolt-components, 0 re-renders for some components”, and with this some icons, images and text fields have disappeared from re-render labels and the color is still darker shade of yellow. Fourth image says “redux batching 6 -&gt; 1 re-renders”, here everything has is re-rendering only once and the color has changed to teal color, implying cheap re-renders. There is still scope for improvement as many elements are still re-rendering, but it’s a long way from “Project start”.*

Let’s see the difference in action now.

[Watch the original video](https://www.youtube.com/shorts/6oo2svMIfYc?feature=share "Embed video"). Video comparing the app before and after applying these fixes, the video on left took 5.3s while on the right took 2.2s to complete the entire add to cart animation

All these optimizations together have greatly improved how fast and smooth our app feels. While our app isn’t universally lightning-fast, eliminating a debilitating 2-second stutter in add to cart action was extremely gratifying.

### What’s Next: Always Making Things Better

Even though we’ve made big progress in making our frontend faster, our work isn’t over. We’ve found more areas to improve:

- **Optimizing other components:** Right now, our listing widget depends on the entire list of cart items due to some edge case. Similarly the footer depends on cart value and progress of coupon ladders). By breaking or isolating this dependency, we will further reduce redraws when cart items change. We defintely can get to the point where only Add to Cart button and the footer re-render. But we are looking at diminishing returns for the amount of code changes required. The next point is probably a better investment;

- **More React Compiler Use:** As we learn more and gain confidence with how the React Compiler works in our Bolt components, we will look for chances to use it in other important parts of our code, aiming to get the most out of its automatic optimization features.

Improving performance is an ongoing process, and it also keeps getting worse as more code is checked in. It’s important to audit your app from time to time to find gaps, and for every highly dynamic state, it’s better to take the time to make right choices early.

What are your experiences with performance problems that grew from small changes? Share your thoughts below!
