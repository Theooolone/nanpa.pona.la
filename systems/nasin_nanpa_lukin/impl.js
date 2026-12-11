systems["nasin_nanpa_lukin"] = (function() {

	const rationals = rational_digit_by_digit(
		["ala", "wan", "tu", "poki", "lipu", "luka", "pan", "sona", "mama", "pipi"],
		"weka",
		"sike"
	);

	// "best fit", "match input".
	const mode = "best fit";

	function scientific_notation(significand, exponent) {
		return rationals(significand) + " pi " + rationals(exponent);
	}

	return {
		"to": function(input) {
			if (mode === "match input") {
				if (is_scientific_notation(input) && input.input_base === 10n) {
					return scientific_notation(input.value.significand, input.value.exponent);
				}
				let value = input.value;
				value.expect_terminates(10n);
				return rationals(value);
			};
			let best_fit = output_method_heuristic(input, 10n, ["scientific notation"]);
			if (best_fit.type === "scientific notation") {
				return scientific_notation(best_fit.significand, best_fit.exponent);
			} else {
				return rationals(best_fit.value);
			}
		},

		"from": function(string, base) {
			throw new Error("Requires robust from system conversion stuff in system_calculation.js, implementation awaiting!");
		}
	};
})();
