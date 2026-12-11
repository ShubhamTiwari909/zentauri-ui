import { mount } from "svelte";
import HeroEntrance from "./HeroEntrance.svelte";
import "./index.css";

mount(HeroEntrance, { target: document.getElementById("app")! });
