import React, { useEffect, useRef } from "react";
import { Facets, frost, useTurn } from "./presentation/Frost";
import { usePrefs } from "./preferences";
import { Animated, View, Image } from "react-native";
import { iconFor, icons } from "./productIcons";
import { SvgXml } from "react-native-svg";
const defs =
  '\n<linearGradient id="l" x2=".8" y2="1"><stop stop-color="#fff"/><stop offset=".38" stop-color="#d1ecff"/><stop offset="1" stop-color="#addbff"/></linearGradient>\n<linearGradient id="r" x2=".3" y2="1"><stop stop-color="#f6fdff"/><stop offset=".5" stop-color="#bee3ff"/><stop offset="1" stop-color="#98d4fa"/></linearGradient>\n<linearGradient id="metal" x2="1" y2=".3"><stop stop-color="#415f7a"/><stop offset=".23" stop-color="#b8d4e6"/><stop offset=".5" stop-color="#7897ae"/><stop offset="1" stop-color="#304d69"/></linearGradient>\n<radialGradient id="pad" cx=".3" cy=".2" r=".95"><stop stop-color="#c5def0"/><stop offset=".63" stop-color="#81a3bf"/><stop offset="1" stop-color="#476783"/></radialGradient>\n<radialGradient id="shadow"><stop stop-color="#649ddd" stop-opacity=".36"/><stop offset="1" stop-color="#649ddd" stop-opacity="0"/></radialGradient>\n<g id="head"><path d="M78 150C46 11 232 8 201 149" fill="none" stroke="url(#metal)" stroke-width="12"/><path d="M76 96C91 32 184 24 201 96" fill="none" stroke="url(#pad)" stroke-width="17" stroke-linecap="round"/><path d="M81 81Q132 6 197 81" fill="none" stroke="#e1f4ff" stroke-width="2" opacity=".7"/>\n<g transform="rotate(-18 93 162)"><rect x="64" y="121" width="56" height="84" rx="27" fill="url(#metal)"/><ellipse cx="102" cy="163" rx="24" ry="42" fill="#435f78" stroke="#91acc2" stroke-width="3"/><ellipse cx="104" cy="163" rx="14" ry="29" fill="#233e56"/></g>\n<g transform="rotate(22 181 169)"><rect x="142" y="122" width="64" height="92" rx="31" fill="#405d77" stroke="#809eb7" stroke-width="3"/><rect x="155" y="120" width="68" height="94" rx="32" fill="url(#pad)" stroke="#b2cddd" stroke-width="1.6"/><path d="M171 129Q160 138 160 161" fill="none" stroke="#e9faff" stroke-width="2"/><rect x="185" y="117" width="14" height="5" rx="2" fill="#617d94"/></g></g>\n<g id="shoe" transform="rotate(-20 140 140)"><path d="M49 163Q49 149 106 139L152 86Q165 73 173 104L211 95L225 173Q119 200 49 179Z" fill="#70b7bd" stroke="#407d93" stroke-width="5"/><path d="M49 172Q119 187 225 164" fill="none" stroke="white" stroke-width="16"/><path d="M129 109l24 14m-35-1 24 14m-36 0 24 14" stroke="white" stroke-width="6"/></g>\n<g id="bag"><path d="M105 111V86a35 35 0 0 1 70 0v25" fill="none" stroke="#354862" stroke-width="9"/><path d="M74 95H206L220 198H60Z" fill="#293e59"/><path d="M74 95H206L191 145H89Z" fill="url(#metal)"/><rect x="128" y="134" width="24" height="20" rx="5" fill="#f0cd96"/></g>\n<g id="lock"><rect x="104" y="131" width="72" height="60" rx="12" fill="#528ec3"/><path d="M119 134V112a21 21 0 0 1 42 0v22" fill="none" stroke="#528ec3" stroke-width="10"/><circle cx="140" cy="158" r="7" fill="white"/></g>\n<g id="box"><path d="M75 103L140 72L205 103V177L140 210L75 177Z" fill="#6994bc"/><path d="M75 103L140 136L205 103L140 72Z" fill="#b0cce4"/><path d="M140 136V210M105 88L171 120V158" stroke="#edf8ff" fill="none" stroke-width="8"/></g>\n';
const back =
    '\n<g ><path fill="url(#l)" d="M25 72L140 11L255 72V205L140 267L25 205Z"/><path fill="url(#r)" d="M140 134L255 72V205L140 267Z"/><path fill="#e2f4ff" d="M25 72L140 11L255 72L140 134Z"/></g>',
  front =
    '\n\n<g  stroke-linejoin="round"><path d="M25 72L140 134V267L25 205Z" fill="url(#l)" fill-opacity=".44" stroke="#fff" stroke-opacity=".16" stroke-width="3"/><path d="M140 134L255 72V205L140 267Z" fill="url(#r)" fill-opacity=".28" stroke="#d7f4ff" stroke-width="3"/><path d="M25 72L140 11L255 72L140 134Z" stroke="#f8fdff" stroke-width="1" fill="white" fill-opacity=".14"/><path d="M42 100V164M140 135V234M159 124L243 79M49 84L128 128" stroke="white" stroke-linecap="round" opacity=".88" stroke-width="6"/><path d="M28 200L125 153L93 241ZM144 262L250 125V205" fill="#e0fbff" opacity=".24"/><g fill="white" opacity="0"><path  d="M220 27Q221 49 238 50Q222 51 220 72Q218 52 202 50Q218 48 220 27"/><path  d="M52 166Q52 180 65 181Q52 182 52 196Q50 182 39 181Q51 179 52 166"/><circle cx="232" cy="175" r="4"/><circle cx="225" cy="186" r="2"/></g></g>',
  shadow =
    '<ellipse fill="url(#shadow)" opacity=".16" cx="140" cy="249" rx="118" ry="25"/>';
function layer(paths: string) {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 280"><defs>' +
    defs +
    "</defs>" +
    paths +
    "</svg>"
  );
}
export default function Ice({
  kind = "head",
  name = "",
  photo = undefined as string | undefined,
  interactive = false,
  size = 226,
  mode = "still",
  thaw = 0,
  cracked = false,
}) {
  const [broken, fail] = React.useState<string>();
  const { yaw, turn, gesture } = useTurn(size);
  const en = usePrefs((p) => p.language === "en");
  const phase = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    phase.setValue(0);
    const options = {
      duration: mode === "float" ? 2100 : 1050,
      useNativeDriver: true,
    };
    const seq =
      mode === "float"
        ? Animated.loop(
            Animated.sequence([
              Animated.timing(phase, { ...options, toValue: 1 }),
              Animated.timing(phase, { ...options, toValue: 0 }),
            ]),
          )
        : Animated.timing(phase, { ...options, toValue: 1 });
    seq.start();
    return () => seq.stop();
  }, [mode]);
  const melted = mode === "melt",
    dry = mode === "dry",
    freeze = mode === "freeze";
  const opacity = melted
    ? Animated.multiply(Animated.subtract(1, phase), 0.63)
    : freeze
      ? phase
      : 1 - thaw * 0.34;
  const height = 1 - 0.64 * thaw;
  const cracks = cracked
    ? '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M246 76L207 128L217 143L181 184L185 209L150 242M207 128L177 134L155 161M181 184L217 180L237 195M34 89L64 135L54 158L86 194L83 215M64 135L92 146L114 176" stroke="#599cdd" stroke-width="4" opacity=".65"/><path d="M246 75L207 127L217 142L181 183L185 208L150 241M207 127L177 133L155 160M181 183L217 179L237 194M34 88L64 134L54 157L86 193L83 214M64 134L92 145L114 175" stroke="white" stroke-width="2.8"/></g>'
    : "";

  const sheet = {
    position: "absolute" as const,
    width: size,
    height: size,
    top: 0,
    left: 0,
  };
  const iceStyle: React.ComponentProps<typeof Animated.View>["style"] = [
    sheet,
    {
      opacity,
      transform: [
        {
          translateY: melted
            ? phase.interpolate({
                inputRange: [0, 1],
                outputRange: [size * (1 - height) * 0.42, size * 0.39],
              })
            : size * (1 - height) * 0.42,
        },
        {
          scaleY: melted
            ? phase.interpolate({
                inputRange: [0, 1],
                outputRange: [height, 0.08],
              })
            : height,
        },
      ],
    },
  ];
  const symbol = iconFor(name, kind);
  const custom = Object.prototype.hasOwnProperty.call(icons, symbol)
    ? icons[symbol as keyof typeof icons]
    : null;
  const item = ["head", "bag", "shoe", "box", "lock"].includes(kind)
    ? kind
    : "box";
  const img =
    (custom ? '<g transform="' : '<use href="#' + item + '" transform="') +
    (kind === "lock"
      ? "translate(25 116) scale(.45) skewY(18)"
      : dry
        ? "translate(-21 -10) scale(1.15)"
        : "translate(28 28) scale(.8)") +
    (custom ? '">' + custom + "</g>" : '"/>');
  return (
    <Animated.View
      {...(interactive ? gesture.panHandlers : {})}
      accessible={interactive}
      accessibilityRole={interactive ? "adjustable" : undefined}
      accessibilityLabel={
        interactive ? (en ? "Rotate ice" : "Buzu döndür") : undefined
      }
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) =>
        turn(yaw + (e.nativeEvent.actionName === "increment" ? 0.4 : -0.4))
      }
      style={{
        ...(interactive ? { touchAction: "pan-y" as const } : {}),
        width: size,
        height: size,
        alignSelf: "center",
        transform: [
          { translateY: mode === "float" ? Animated.multiply(phase, -9) : 0 },
        ],
      }}
    >
      <View style={sheet}>
        <SvgXml xml={layer(shadow)} width={size} height={size} />
      </View>
      {!dry && (
        <Animated.View style={iceStyle}>
          {kind === "lock" ? (
            <SvgXml xml={layer(back)} width={size} height={size} />
          ) : (
            <Facets
              front={false}
              color={frost(symbol)}
              size={size}
              yaw={yaw}
              cracked={false}
            />
          )}
        </Animated.View>
      )}
      <View style={sheet}>
        {photo && broken !== photo ? (
          <Image
            onError={() => fail(photo)}
            source={{ uri: photo }}
            resizeMode="cover"
            style={{
              position: "absolute",
              left: size * (dry ? 0.12 : 0.24),
              top: size * (dry ? 0.12 : 0.24),
              width: size * (dry ? 0.76 : 0.52),
              height: size * (dry ? 0.76 : 0.52),
              borderRadius: size * 0.095,
            }}
          />
        ) : (
          <SvgXml xml={layer(img)} width={size} height={size} />
        )}
      </View>
      {!dry && (
        <Animated.View style={iceStyle}>
          {kind === "lock" ? (
            <SvgXml xml={layer(front + cracks)} width={size} height={size} />
          ) : (
            <Facets
              front
              color={frost(symbol)}
              size={size}
              yaw={yaw}
              cracked={cracked}
            />
          )}
        </Animated.View>
      )}
    </Animated.View>
  );
}
