// Only the game entry needs the WAV loader. Headless simulations can still
// use the soundscape without bundled assets or a browser.
export const foleyClips={
 steps:[require('../foley/steps0.wav'),require('../foley/steps1.wav'),require('../foley/steps2.wav'),
        require('../foley/steps3.wav'),require('../foley/steps4.wav'),require('../foley/steps5.wav')],
 impact:[require('../foley/blow0.wav'),require('../foley/blow1.wav'),require('../foley/blow2.wav'),require('../foley/blow3.wav')],
 clang:[require('../foley/chime0.wav')],
 whoosh:[require('../foley/chime1.wav')],
 motor:[require('../foley/motor0.wav'),require('../foley/motor1.wav'),require('../foley/motor2.wav'),require('../foley/motor3.wav')]
}
