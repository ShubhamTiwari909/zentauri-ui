import { mount } from "svelte";
import LoadingDots from "./LoadingDots.svelte";
import "./index.css";

mount(LoadingDots, { target: document.getElementById("app")! });
