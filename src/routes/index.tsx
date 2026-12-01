import { component$, useSignal } from "@builder.io/qwik";
import { routeLoader$, type DocumentHead } from "@builder.io/qwik-city";

import { profile, timeline } from "~/data/profile";
import { domains, projects } from "~/data/projects";
import { stack } from "~/data/stack";
import { getGithubStats } from "~/lib/github";

