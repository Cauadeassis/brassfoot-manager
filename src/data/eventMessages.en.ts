import { eventMessages } from "./eventMessages";

export const englishEventMessages: typeof eventMessages = {
  shot: {
    open_play: {
      goal: {
        icon: "⚽",
        messages: {
          low: [
            "{shooter} rolls the ball into the net.",
            "{shooter} scores an ugly one.",
            "{shooter} scores after a howler from {goalkeeper}.",
          ],
          medium: [
            "{shooter} finds the bottom-left corner!",
            "{shooter} places the shot and scores!",
            "Great play, and {shooter} finds the back of the net!",
          ],
          high: [
            "{shooter}! {shooter}! WHAT A GOAL!",
            "{shooter} with the bicycle kick, unbelievable! GOOOOAL!",
            "WHAT A GOAL BY {shooter}!",
          ],
        },
      },
      defended: {
        icon: "🧤",
        messages: {
          low: [
            "A weak shot from {shooter}. {goalkeeper} gathers it with ease.",
          ],
          medium: [
            "{shooter} shoots, but {goalkeeper} holds it in the middle.",
            "Good effort from {shooter}, but {goalkeeper} makes a clean save.",
          ],
          high: ["A rocket from {shooter}, but {goalkeeper} safely holds on!"],
        },
      },
      corner: {
        icon: "🧤",
        messages: {
          low: [
            "{shooter} shoots across goal and {goalkeeper} turns it behind.",
          ],
          medium: [
            "{goalkeeper} tips {shooter}'s shot behind.",
            "{goalkeeper} saves {shooter}'s shot. It's a corner!",
          ],
          high: [
            "INCREDIBLE SAVE! {goalkeeper} tips {shooter}'s shot around the post! Corner!",
            "{shooter} makes {goalkeeper} fly for it! Corner!",
          ],
        },
      },
      missed: {
        icon: "❌",
        messages: {
          low: [
            "{shooter} gets it all wrong and sends it wide.",
            "{shooter} blazes the shot over.",
          ],
          medium: [
            "{shooter} takes the shot, but it goes wide.",
            "A dangerous effort from {shooter}, just past the post!",
          ],
          high: [
            "UNBELIEVABLE! {shooter} misses with only {goalkeeper} to beat!",
          ],
        },
      },
    },
    corner: {
      goal: {
        icon: "⚽",
        messages: {
          low: ["{assistant} takes the corner... {shooter} heads it home!"],
          medium: [
            "{assistant} with the delivery... {shooter} heads it!",
            "{assistant} takes the corner... {shooter} buries it! What a goal!",
          ],
          high: [
            "{assistant} takes the corner... {shooter} volleys it! What a strike!",
            "{assistant} with the corner... {shooter} scores with a bicycle kick! GOOOOAL!",
          ],
        },
      },
      defended: {
        icon: "🧤",
        messages: {
          low: [
            "{assistant} takes the corner... A weak header from {shooter}. {goalkeeper} holds it.",
          ],
          medium: [
            "{assistant} takes the corner... {shooter} gets a header away, but {goalkeeper} saves!",
            "{assistant} with the delivery... {shooter} heads it, but {goalkeeper} makes the save!",
          ],
          high: [
            "{assistant} takes the corner... WHAT A SAVE! {goalkeeper} holds {shooter}'s header!",
          ],
        },
      },
      missed: {
        icon: "❌",
        messages: {
          low: [
            "{assistant} takes a dreadful corner straight into {goalkeeper}'s hands.",
          ],
          medium: [
            "{assistant} takes the corner... {shooter} misses the header and sends it wide!",
          ],
          high: [
            "{assistant} takes the corner... {shooter} wastes the chance with a header wide!",
          ],
        },
      },
    },
    free_kick: {
      goal: {
        icon: "⚽",
        messages: {
          low: [
            "{shooter} rolls the ball into the net.",
            "{shooter} scores an ugly one.",
            "{shooter} scores after a howler from {goalkeeper}.",
          ],
          medium: [
            "{shooter} finds the bottom-left corner!",
            "{shooter} places the shot and scores!",
            "Great play, and {shooter} finds the back of the net!",
          ],
          high: [
            "{shooter}! {shooter}! WHAT A GOAL!",
            "{shooter} with the bicycle kick, unbelievable! GOOOOAL!",
            "WHAT A GOAL BY {shooter}!",
          ],
        },
      },
      defended: {
        icon: "🧤",
        messages: {
          low: [
            "A weak shot from {shooter}. {goalkeeper} gathers it with ease.",
          ],
          medium: [
            "{shooter} shoots, but {goalkeeper} holds it in the middle.",
            "Good effort from {shooter}, but {goalkeeper} makes a clean save.",
          ],
          high: ["A rocket from {shooter}, but {goalkeeper} safely holds on!"],
        },
      },
      missed: {
        icon: "❌",
        messages: {
          low: [
            "{shooter} gets it all wrong and sends it wide.",
            "{shooter} blazes the shot over.",
          ],
          medium: [
            "{shooter} takes the shot, but it goes wide.",
            "A dangerous effort from {shooter}, just past the post!",
          ],
          high: [
            "UNBELIEVABLE! {shooter} misses with only {goalkeeper} to beat!",
          ],
        },
      },
      blocked: {
        icon: "🧱",
        messages: {
          low: ["The wall blocks {shooter}'s shot."],
          medium: ["{shooter} takes the free kick, but it hits the wall."],
          high: [
            "The wall throws itself in front of {shooter}'s powerful shot!",
          ],
        },
      },
    },
  },
  foul: {
    awarded: {
      penalty: "{playerCommitted} fouls {playerSuffered}. Penalty!",
      free_kick: "{playerCommitted} fouls {playerSuffered}. Free kick!",
    },
    outcome: {
      penalty: {
        missed: "{playerSuffered} misses the penalty.",
        saved: "{goalkeeper} saves {playerSuffered}'s penalty.",
        goal: "{playerSuffered} scores the penalty!",
      },
      free_kick: {
        missed: "{playerSuffered} misses the free kick.",
        blocked: "{playerSuffered}'s free kick hits the wall.",
        saved: "{goalkeeper} saves {playerSuffered}'s free kick.",
        goal: "{playerSuffered} scores from the free kick!",
      },
    },
  },
  card: {
    yellow: {
      icon: "🟨",
      messages: {
        low: [
          "Terrible refereeing! {player} gets booked for nothing.",
          "{player} protests too much and gets a yellow card.",
        ],
        medium: ["The referee disapproves and books {player}."],
        high: ["A dangerous tackle from {player}! Lucky to only get a yellow."],
      },
    },
    red: {
      icon: "🟥",
      messages: {
        low: ["{player} is sent off.", "A straight red for {player}."],
        medium: [
          "{player} insults the referee and is sent off!",
          "{player} makes a bad tackle and sees red!",
        ],
        high: [
          "{player} has completely lost their head. Sent off!",
          "That was outrageous from {player}! They nearly broke their opponent's leg!",
        ],
      },
    },
  },
  substitution: {
    icon: "🔄",
    messages: [
      "Substitution: {playerOut} comes off and {playerIn} comes on.",
      "The manager takes off {playerOut} and brings on {playerIn}.",
      "{playerOut} leaves the pitch; {playerIn} comes on to change the game.",
    ],
  },
};

export const englishMatchResultMessages = {
  draw: "A {home}–{away} draw!",
  win: "{team} wins {home}–{away}!",
  defeat: "{team} wins away, {home}–{away}!",
} as const;

